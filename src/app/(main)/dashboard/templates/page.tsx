import type { Metadata } from "next";

import { TemplateList } from "./_components/template-list";

export const metadata: Metadata = { title: "Templates · Label Works" };

export default function Page() {
  return <TemplateList />;
}
