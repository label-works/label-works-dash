import type { Metadata } from "next";

import { ListEditor } from "@/components/oms/list-editor";
import { PageHeader } from "@/components/oms/ui";
import { requireStoreUser } from "@/server/oms/page-user";
import { getSiteList } from "@/server/site";

import { savePages } from "../actions";

export const metadata: Metadata = { title: "Website pages · Label Works" };

export default async function Page() {
  const { uid } = await requireStoreUser();
  const pages = (await getSiteList(uid, "pages")) ?? [];

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <PageHeader
        title="Pages"
        description="Website pages and blog posts. Add them to the header or footer from Menus."
      />
      <ListEditor
        action={savePages}
        initial={pages}
        titleField="title"
        addLabel="Add page"
        blank={{
          kind: "page",
          title: "",
          slug: "",
          body: "",
          imageUrl: "",
          date: "",
          seoTitle: "",
          seoDescription: "",
          published: true,
        }}
        fields={[
          {
            name: "kind",
            label: "Type",
            type: "select",
            options: [
              { value: "page", label: "Page" },
              { value: "post", label: "Blog post" },
            ],
          },
          { name: "title", label: "Title" },
          { name: "slug", label: "Address, e.g. about-us" },
          { name: "body", label: "Content (empty line starts a new paragraph, ## starts a heading)", type: "textarea" },
          { name: "imageUrl", label: "Cover image URL, https (optional)", type: "url" },
          { name: "date", label: "Date for blog posts (YYYY-MM-DD)" },
          { name: "seoTitle", label: "Search title" },
          { name: "seoDescription", label: "Search description" },
          { name: "published", label: "Published", type: "checkbox" },
        ]}
      />
    </div>
  );
}
