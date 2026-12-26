import "server-only";

import { decrypt, encrypt } from "@/server/crypto";
import { col } from "@/server/oms/db";

export interface Repo {
  owner: string;
  repo: string;
  branch: string;
}

export interface FileChange {
  path: string;
  /** null deletes the file. */
  content: string | null;
  encoding: "utf-8" | "base64";
}

const ref = (uid: string) => col(uid, "meta").doc("github");

export async function getRepo(uid: string): Promise<(Repo & { token: string }) | null> {
  const doc = await ref(uid).get();
  if (!doc.exists) return null;
  const data = doc.data() as Repo & { token: string };
  return { ...data, token: decrypt(data.token) };
}

async function github<T>(token: string, path: string, init?: { method: string; body: object }): Promise<T> {
  const response = await fetch(`https://api.github.com${path}`, {
    method: init?.method,
    body: init ? JSON.stringify(init.body) : undefined,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "X-GitHub-Api-Version": "2022-11-28",
    },
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) {
    const reason =
      response.status === 401
        ? "GitHub did not accept the token."
        : response.status === 403 || response.status === 404
          ? "Not found, or the token has no access. It needs “Contents: read and write” on this repository."
          : response.status === 409
            ? "The repository is empty. Add a first file on GitHub, then try again."
            : `GitHub answered ${response.status}.`;
    throw new Error(reason);
  }
  return (await response.json()) as T;
}

const base = ({ owner, repo }: Repo) => `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
const branchPath = (branch: string) => branch.split("/").map(encodeURIComponent).join("/");

async function head(repo: Repo & { token: string }) {
  const data = await github<{ object: { sha: string } }>(
    repo.token,
    `${base(repo)}/git/ref/heads/${branchPath(repo.branch)}`,
  );
  return data.object.sha;
}

export async function connectRepo(uid: string, repo: Repo, token: string) {
  await head({ ...repo, token });
  await ref(uid).set({ ...repo, token: encrypt(token) });
}

export async function disconnectRepo(uid: string) {
  await ref(uid).delete();
}

/** All files of the branch, with the commit they were read from. */
export async function listFiles(repo: Repo & { token: string }) {
  const commit = await head(repo);
  const tree = await github<{ tree: { path: string; type: string; sha: string; size?: number }[]; truncated: boolean }>(
    repo.token,
    `${base(repo)}/git/trees/${commit}?recursive=1`,
  );
  const files = tree.tree.filter((item) => item.type === "blob").map(({ path, sha, size }) => ({ path, sha, size }));
  return { commit, files, truncated: tree.truncated };
}

export async function readFile(repo: Repo & { token: string }, sha: string) {
  const blob = await github<{ content: string; size: number }>(repo.token, `${base(repo)}/git/blobs/${sha}`);
  if (blob.size > 500_000) throw new Error("This file is too large to edit here (over 500 KB).");
  const bytes = Buffer.from(blob.content, "base64");
  if (bytes.includes(0)) throw new Error("This is not a text file.");
  return bytes.toString("utf8");
}

/** One commit for all changes. Refuses if the branch moved since the files were loaded. */
export async function commitFiles(
  repo: Repo & { token: string },
  parent: string,
  message: string,
  changes: FileChange[],
) {
  if ((await head(repo)) !== parent) {
    throw new Error("The repository changed on GitHub. Copy your edits, reload the files and apply them again.");
  }
  const previous = await github<{ tree: { sha: string } }>(repo.token, `${base(repo)}/git/commits/${parent}`);
  const tree = await Promise.all(
    changes.map(async (change) => {
      const entry = { path: change.path, mode: "100644", type: "blob" };
      if (change.content === null) return { ...entry, sha: null };
      const blob = await github<{ sha: string }>(repo.token, `${base(repo)}/git/blobs`, {
        method: "POST",
        body: { content: change.content, encoding: change.encoding },
      });
      return { ...entry, sha: blob.sha };
    }),
  );
  const next = await github<{ sha: string }>(repo.token, `${base(repo)}/git/trees`, {
    method: "POST",
    body: { base_tree: previous.tree.sha, tree },
  });
  const commit = await github<{ sha: string }>(repo.token, `${base(repo)}/git/commits`, {
    method: "POST",
    body: { message, tree: next.sha, parents: [parent] },
  });
  await github(repo.token, `${base(repo)}/git/refs/heads/${branchPath(repo.branch)}`, {
    method: "PATCH",
    body: { sha: commit.sha, force: false },
  });
  return commit.sha;
}
