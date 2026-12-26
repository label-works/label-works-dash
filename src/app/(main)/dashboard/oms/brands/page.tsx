import type { Metadata } from "next";

import { TaxonomyScreen } from "../taxonomy-screen";

export const metadata: Metadata = { title: "Brands · Label Works" };

export default function Page() {
  return <TaxonomyScreen kind="brands" title="Brands" noun="brand" />;
}
