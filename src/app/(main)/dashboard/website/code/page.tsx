import type { Metadata } from "next";

import { PageHeader } from "@/components/oms/ui";
import { getRepo } from "@/server/github";
import { requireStoreUser } from "@/server/oms/page-user";

import { CodeEditor } from "./code-editor";
import { ConnectForm, Disconnect } from "./repo-forms";

export const metadata: Metadata = { title: "Code editor · Label Works" };

export default async function Page() {
  const { uid } = await requireStoreUser();
  const connection = await getRepo(uid);

  if (!connection) {
    return (
      <div className="mx-auto flex w-full max-w-xl flex-col gap-4">
        <PageHeader
          title="Code editor"
          description="Connect your website's GitHub repository to edit and commit here."
        />
        <ConnectForm />
      </div>
    );
  }

  // The token stays on the server.
  const { owner, repo, branch } = connection;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <PageHeader
          title="Code editor"
          description={`${owner}/${repo} · ${branch}. Commits go straight to this branch.`}
        />
        <Disconnect />
      </div>
      <CodeEditor owner={owner} repo={repo} branch={branch} />
    </div>
  );
}
