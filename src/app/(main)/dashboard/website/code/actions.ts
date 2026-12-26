"use server";

import { revalidatePath } from "next/cache";

import { z } from "zod";

import type { ActionResult } from "@/components/oms/forms";
import { getActiveUser } from "@/server/auth/session";
import * as github from "@/server/github";

const name = z
  .string()
  .trim()
  .regex(/^[\w.-]+$/, "Letters, numbers, dot, dash and underscore only");
const repoSchema = z.object({
  owner: name,
  repo: name,
  branch: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .regex(/^(?!.*\.\.)[\w./-]+$/),
  token: z.string().trim().min(20, "Paste a GitHub access token").max(300),
});

const filePath = z
  .string()
  .max(300)
  .refine(
    (path) => path.split("/").every((part) => part && part !== "." && part !== ".." && part !== ".git"),
    "Not a valid file path",
  )
  // Secrets must never be committed.
  .refine((path) => !/(^|\/)\.env(\.(?!example$)[^/]*)?$/.test(path), ".env files cannot be committed");

const commitSchema = z.object({
  parent: z.string().regex(/^[a-f0-9]{40}$/),
  message: z.string().trim().min(3, "Write a short commit message").max(200),
  changes: z
    .array(z.object({ path: filePath, content: z.string().nullable(), encoding: z.enum(["utf-8", "base64"]) }))
    .min(1)
    .max(30),
});

type Result<T> = { data: T; error?: never } | { error: string; data?: never };

async function withRepo<T>(
  run: (repo: NonNullable<Awaited<ReturnType<typeof github.getRepo>>>) => Promise<T>,
): Promise<Result<T>> {
  const user = await getActiveUser();
  if (!user) return { error: "Please sign in again." };
  try {
    const repo = await github.getRepo(user.uid);
    if (!repo) return { error: "Connect a repository first." };
    return { data: await run(repo) };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "GitHub request failed." };
  }
}

export async function connectGithub(_: ActionResult, form: FormData): Promise<ActionResult> {
  const user = await getActiveUser();
  if (!user) return { error: "Please sign in again." };
  const input = repoSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return { error: `${input.error.issues[0].path.join(".")}: ${input.error.issues[0].message}` };
  const { token, ...repo } = input.data;
  try {
    await github.connectRepo(user.uid, repo, token);
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not connect." };
  }
  revalidatePath("/dashboard/website/code");
  return { ok: "Repository connected." };
}

export async function disconnectGithub(): Promise<ActionResult> {
  const user = await getActiveUser();
  if (!user) return { error: "Please sign in again." };
  await github.disconnectRepo(user.uid);
  revalidatePath("/dashboard/website/code");
  return { ok: "Disconnected." };
}

export async function loadFiles() {
  return withRepo(github.listFiles);
}

export async function openFile(sha: string) {
  return withRepo((repo) => {
    if (!/^[a-f0-9]{40}$/.test(sha)) throw new Error("Unknown file.");
    return github.readFile(repo, sha);
  });
}

export async function commitChanges(payload: z.input<typeof commitSchema>) {
  const input = commitSchema.safeParse(payload);
  if (!input.success) return { error: input.error.issues[0].message };
  const { parent, message, changes } = input.data;
  return withRepo((repo) => github.commitFiles(repo, parent, message, changes));
}
