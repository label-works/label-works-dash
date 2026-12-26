import type { Metadata } from "next";

import { ListEditor } from "@/components/oms/list-editor";
import { PageHeader } from "@/components/oms/ui";
import { requireStoreUser } from "@/server/oms/page-user";
import { getSiteList } from "@/server/site";

import { saveFaqs } from "../actions";

export const metadata: Metadata = { title: "Website FAQs · Label Works" };

export default async function Page() {
  const { uid } = await requireStoreUser();
  const faqs = (await getSiteList(uid, "faqs")) ?? [];

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <PageHeader
        title="FAQs"
        description="Questions customers ask. Search engines and AI assistants read these too."
      />
      <ListEditor
        action={saveFaqs}
        initial={faqs}
        titleField="question"
        addLabel="Add question"
        blank={{ question: "", answer: "", showOn: "home" }}
        fields={[
          { name: "question", label: "Question" },
          { name: "answer", label: "Short, direct answer", type: "textarea" },
          {
            name: "showOn",
            label: "Where to show (the FAQ page lists all except hidden)",
            type: "select",
            options: [
              { value: "home", label: "Home page" },
              { value: "product", label: "Every product page" },
              { value: "faq", label: "FAQ page only" },
              { value: "hidden", label: "Hidden" },
            ],
          },
        ]}
      />
    </div>
  );
}
