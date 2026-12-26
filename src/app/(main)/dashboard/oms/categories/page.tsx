import type { Metadata } from "next";

import { TaxonomyScreen } from "../taxonomy-screen";

export const metadata: Metadata = { title: "Categories · Label Works" };

export default function Page() {
  return <TaxonomyScreen kind="categories" title="Categories" noun="category" />;
}
