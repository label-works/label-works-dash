import type { Metadata } from "next";

import { Button } from "@/components/ui/button";
import { requireUser } from "@/server/auth/guard";

import { PostComposer } from "./_components/post-composer";
import { RecentPosts } from "./_components/recent-posts";

export const metadata: Metadata = { title: "Social Posting · Label Works" };

export default async function Page() {
  await requireUser();
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-medium tracking-tight">Social Posting</h1>
          <p className="text-muted-foreground text-sm">Preview only. Facebook and Instagram are not connected yet.</p>
        </div>
        <Button variant="outline" disabled>
          Connect accounts (coming soon)
        </Button>
      </div>
      <PostComposer />
      <RecentPosts />
    </div>
  );
}
