"use client";

import { ActionButton, ActionForm } from "@/components/oms/forms";
import { TextInput } from "@/components/oms/ui";

import { connectGithub, disconnectGithub } from "./actions";

export function ConnectForm() {
  return (
    <ActionForm action={connectGithub} submit="Connect repository" keepValues>
      <TextInput label="GitHub user or organization" name="owner" required />
      <TextInput label="Repository name" name="repo" required />
      <TextInput label="Branch" name="branch" defaultValue="main" required />
      <TextInput label="Access token" name="token" type="password" autoComplete="off" required />
      <div className="rounded-lg border p-3 text-sm">
        <p className="font-medium">Where to get the access token</p>
        <ol className="text-muted-foreground mt-2 list-decimal space-y-1 pl-5">
          <li>Put the website code in a GitHub repository first.</li>
          <li>
            Open{" "}
            <a
              className="text-primary underline"
              href="https://github.com/settings/personal-access-tokens/new"
              target="_blank"
              rel="noreferrer"
            >
              GitHub: new fine-grained token
            </a>{" "}
            and sign in.
          </li>
          <li>Give it a name and an expiry date.</li>
          <li>Under “Repository access” choose “Only select repositories” and pick the website repository.</li>
          <li>Under “Permissions”, add “Contents” and set it to “Read and write”.</li>
          <li>Press “Generate token”, copy it (GitHub shows it only once) and paste it above.</li>
        </ol>
        <p className="text-muted-foreground mt-2">
          The token is stored encrypted. When it expires, disconnect and connect again with a new one.
        </p>
      </div>
    </ActionForm>
  );
}

export function Disconnect() {
  return (
    <ActionButton action={disconnectGithub} variant="outline">
      Disconnect
    </ActionButton>
  );
}
