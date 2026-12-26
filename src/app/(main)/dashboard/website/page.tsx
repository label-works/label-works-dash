import type { Metadata } from "next";

import { PageHeader } from "@/components/oms/ui";
import { requireStoreUser } from "@/server/oms/page-user";
import { listProducts } from "@/server/oms/products";
import { getSiteSettings } from "@/server/site";

import { WebsiteForm } from "./website-form";

export const metadata: Metadata = { title: "Website · Label Works" };

export default async function Page() {
  const { uid } = await requireStoreUser();
  const [{ siteId, settings }, products] = await Promise.all([getSiteSettings(uid), listProducts(uid)]);
  const published = products.filter((product) => product.published).length;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <PageHeader
        title="Website"
        description={`${published} of ${products.length} products are shown on the website.`}
      />
      <div className="rounded-lg border p-3 text-sm">
        {siteId ? (
          <>
            Put this in the website's <code>.env.local</code>:{" "}
            <code className="bg-muted rounded px-1 font-mono select-all">SITE_ID={siteId}</code>
          </>
        ) : (
          "Save once to get the SITE_ID the website needs."
        )}
      </div>
      <WebsiteForm settings={settings} />
    </div>
  );
}
