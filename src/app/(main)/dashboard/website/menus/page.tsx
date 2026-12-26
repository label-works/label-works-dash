import type { Metadata } from "next";

import { ListEditor } from "@/components/oms/list-editor";
import { PageHeader } from "@/components/oms/ui";
import { requireStoreUser } from "@/server/oms/page-user";
import { getSiteList } from "@/server/site";

import { saveMenus } from "../actions";

export const metadata: Metadata = { title: "Website menus · Label Works" };

export default async function Page() {
  const { uid } = await requireStoreUser();
  const menus = (await getSiteList(uid, "menus")) ?? [];

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <PageHeader title="Menus" description="Links in the website header and footer, in this order." />
      <ListEditor
        action={saveMenus}
        initial={menus}
        titleField="label"
        addLabel="Add link"
        blank={{ label: "", url: "/", place: "header" }}
        fields={[
          { name: "label", label: "Text" },
          { name: "url", label: "Link, e.g. /products, /blog, /about-us" },
          {
            name: "place",
            label: "Where",
            type: "select",
            options: [
              { value: "header", label: "Header" },
              { value: "footer", label: "Footer" },
            ],
          },
        ]}
      />
    </div>
  );
}
