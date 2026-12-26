"use client";

import { useCallback, useEffect, useState, useTransition } from "react";

import Editor from "@monaco-editor/react";
import { Blocks, Copy, FilePlus, GitCommitHorizontal, RefreshCw, Trash2, Undo2, Upload } from "lucide-react";
import { useTheme } from "next-themes";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { commitChanges, loadFiles, openFile } from "./actions";

interface RepoFile {
  path: string;
  sha: string;
  size?: number;
}

interface Change {
  content: string | null;
  encoding: "utf-8" | "base64";
}

const MAX_BYTES = 3_000_000;

/** Where the website keeps the components the dashboard can place. */
const REGISTRY = "src/components/custom/index.ts";
const REGISTRY_MARK = "  // New components are added above this line.";

const template = (name: string) => `import type { BlockProps } from "./types";

export default function ${name}({ block }: BlockProps) {
  return (
    <section className="flex flex-col gap-3">
      {block.title && <h2 className="font-semibold text-2xl">{block.title}</h2>}
      <p className="text-neutral-700">{block.text}</p>
    </section>
  );
}
`;

const toBase64 = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

export function CodeEditor({ owner, repo, branch }: { owner: string; repo: string; branch: string }) {
  const [files, setFiles] = useState<RepoFile[]>([]);
  const [commit, setCommit] = useState("");
  const [originals, setOriginals] = useState<Record<string, string>>({});
  const [changes, setChanges] = useState<Record<string, Change>>({});
  const [active, setActive] = useState("");
  const [filter, setFilter] = useState("");
  const [newPath, setNewPath] = useState("");
  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, startTransition] = useTransition();
  const { resolvedTheme } = useTheme();

  const reload = useCallback(() => {
    startTransition(async () => {
      const result = await loadFiles();
      if (result.error !== undefined) return setNotice(result.error);
      setFiles(result.data.files);
      setCommit(result.data.commit);
      setOriginals({});
      setNotice(result.data.truncated ? "This repository is very large; not every file is listed." : "");
    });
  }, []);
  useEffect(reload, [reload]);

  // Warn before leaving with edits that are not committed.
  const pending = Object.keys(changes);
  useEffect(() => {
    if (!pending.length) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [pending.length]);

  const select = (path: string) => {
    setActive(path);
    setNotice("");
    const file = files.find((item) => item.path === path);
    if (!file || originals[path] !== undefined || changes[path]) return;
    startTransition(async () => {
      const result = await openFile(file.sha);
      if (result.error !== undefined) return setNotice(result.error);
      setOriginals((current) => ({ ...current, [path]: result.data }));
    });
  };

  const revert = (path: string) => setChanges(({ [path]: _, ...rest }) => rest);
  const stage = (path: string, change: Change) => setChanges((current) => ({ ...current, [path]: change }));

  const edit = (value = "") => {
    if (value === originals[active]) revert(active);
    else stage(active, { content: value, encoding: "utf-8" });
  };

  const addFile = () => {
    const path = newPath.trim().replace(/^\/+/, "");
    if (!path) return;
    if (files.some((file) => file.path === path)) return select(path);
    stage(path, { content: "", encoding: "utf-8" });
    setActive(path);
    setNewPath("");
  };

  const addComponent = () => {
    const name = newPath.trim();
    if (!/^[A-Z][A-Za-z0-9]{0,59}$/.test(name)) {
      return setNotice("Type a component name in the box first, starting with a capital letter, e.g. SizeChart.");
    }
    const path = `src/components/custom/${name}.tsx`;
    const registry = files.find((file) => file.path === REGISTRY);
    if (!registry) return setNotice(`${REGISTRY} was not found. Connect the website repository.`);
    if (changes[path] || files.some((file) => file.path === path)) return select(path);

    startTransition(async () => {
      let source = changes[REGISTRY]?.content ?? originals[REGISTRY];
      if (source === undefined) {
        const result = await openFile(registry.sha);
        if (result.error !== undefined) return setNotice(result.error);
        source = result.data;
        setOriginals((current) => ({ ...current, [REGISTRY]: result.data }));
      }
      if (!source.includes(REGISTRY_MARK)) return setNotice(`The marker line is missing from ${REGISTRY}.`);
      stage(path, { content: template(name), encoding: "utf-8" });
      stage(REGISTRY, {
        content: `import ${name} from "./${name}";\n${source.replace(REGISTRY_MARK, `  ${name},\n${REGISTRY_MARK}`)}`,
        encoding: "utf-8",
      });
      setActive(path);
      setNewPath("");
      setNotice(`After commit and deploy, add “Custom component” named ${name} in Website > Components.`);
    });
  };

  const upload = async (list: FileList | null) => {
    const folder = newPath.trim().replace(/^\/+|\/+$/g, "");
    for (const file of Array.from(list ?? [])) {
      if (file.size > MAX_BYTES) {
        setNotice(`${file.name} is larger than 3 MB.`);
        continue;
      }
      stage(folder ? `${folder}/${file.name}` : file.name, { content: await toBase64(file), encoding: "base64" });
    }
  };

  const save = () => {
    const size = Object.values(changes).reduce((total, change) => total + (change.content?.length ?? 0), 0);
    if (size > MAX_BYTES) return setNotice("Too much in one commit. Commit fewer or smaller files.");
    startTransition(async () => {
      const result = await commitChanges({
        parent: commit,
        message,
        changes: Object.entries(changes).map(([path, change]) => ({ path, ...change })),
      });
      if (result.error !== undefined) return setNotice(result.error);
      setChanges({});
      setMessage("");
      setActive("");
      reload();
      setNotice(`Committed ${result.data.slice(0, 7)} to ${branch}.`);
    });
  };

  const paths = [...new Set([...files.map((file) => file.path), ...pending])]
    .filter((path) => path.toLowerCase().includes(filter.toLowerCase()))
    .sort();
  const current = changes[active];
  const text = current ? current.content : originals[active];
  const isText = Boolean(active) && current?.encoding !== "base64" && typeof text === "string";
  const rawUrl = `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${active.split("/").map(encodeURIComponent).join("/")}`;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          className="w-64"
          aria-label="New file path or upload folder"
          placeholder="File path, folder or component name"
          value={newPath}
          onChange={(e) => setNewPath(e.target.value)}
        />
        <Button variant="outline" onClick={addFile} disabled={!newPath.trim()}>
          <FilePlus />
          New file
        </Button>
        <Button variant="outline" onClick={addComponent} disabled={busy || !newPath.trim()}>
          <Blocks />
          New component
        </Button>
        <label className="border-input hover:bg-muted flex h-9 cursor-pointer items-center gap-2 rounded-md border px-3 text-sm font-medium focus-within:ring-2">
          <Upload className="size-4" />
          Upload files
          <input
            type="file"
            multiple
            className="sr-only"
            onChange={(e) => upload(e.target.files).finally(() => (e.target.value = ""))}
          />
        </label>
        <Button variant="ghost" onClick={reload} disabled={busy}>
          <RefreshCw />
          Reload
        </Button>
      </div>

      <p aria-live="polite" className="text-muted-foreground min-h-5 text-sm">
        {busy ? "Working…" : notice}
      </p>

      <div className="grid gap-3 lg:grid-cols-[16rem_1fr]">
        <div className="flex h-[32rem] flex-col gap-2 rounded-lg border p-2">
          <Input
            aria-label="Search files"
            placeholder="Search files"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
          <ul className="flex-1 overflow-auto">
            {paths.map((path) => (
              <li key={path}>
                <button
                  type="button"
                  title={path}
                  onClick={() => select(path)}
                  className={`w-full truncate rounded px-2 py-1 text-left font-mono text-xs ${path === active ? "bg-muted font-semibold" : "hover:bg-muted"}`}
                >
                  {changes[path] ? (changes[path].content === null ? "✕ " : "● ") : ""}
                  {path}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex h-[32rem] flex-col overflow-hidden rounded-lg border">
          {active && (
            <div className="flex items-center gap-1 border-b p-1 pl-3">
              <span className="min-w-0 flex-1 truncate font-mono text-xs">{active}</span>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Copy raw file link"
                title="Copy raw link (works for public repositories)"
                onClick={() => navigator.clipboard.writeText(rawUrl).then(() => setNotice("Link copied."))}
              >
                <Copy />
              </Button>
              {current && (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Undo changes"
                  title="Undo changes"
                  onClick={() => revert(active)}
                >
                  <Undo2 />
                </Button>
              )}
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Delete file"
                title="Delete file"
                onClick={() =>
                  files.some((f) => f.path === active)
                    ? stage(active, { content: null, encoding: "utf-8" })
                    : revert(active)
                }
              >
                <Trash2 />
              </Button>
            </div>
          )}
          {isText ? (
            <Editor
              height="100%"
              path={active}
              value={text as string}
              onChange={edit}
              theme={resolvedTheme === "dark" ? "vs-dark" : "light"}
              options={{ minimap: { enabled: false }, fontSize: 13 }}
            />
          ) : (
            <p className="text-muted-foreground m-auto p-4 text-center text-sm">
              {!active
                ? "Choose a file to edit."
                : current?.content === null
                  ? "Will be deleted on commit."
                  : current
                    ? "Uploaded file, ready to commit."
                    : "No preview."}
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-lg border p-3">
        <Input
          className="min-w-60 flex-1"
          aria-label="Commit message"
          placeholder="Commit message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
        <Button onClick={save} disabled={busy || !pending.length || message.trim().length < 3}>
          <GitCommitHorizontal />
          Commit {pending.length} {pending.length === 1 ? "file" : "files"} to {branch}
        </Button>
      </div>
    </div>
  );
}
