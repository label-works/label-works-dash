import { ActionButton, ActionForm } from "@/components/oms/forms";
import { Empty, PageHeader, TextInput } from "@/components/oms/ui";
import { Card, CardContent } from "@/components/ui/card";
import { requireStoreUser } from "@/server/oms/page-user";
import { listProducts } from "@/server/oms/products";
import { listNames, type TaxonomyKind } from "@/server/oms/taxonomy";

import { addTaxonomy, removeTaxonomy } from "./actions";

export async function TaxonomyScreen({
  kind,
  title,
  noun,
}: {
  kind: TaxonomyKind;
  title: string;
  noun: "category" | "brand";
}) {
  const { uid } = await requireStoreUser();
  const [items, products] = await Promise.all([listNames(uid, kind), listProducts(uid)]);
  return (
    <div className="flex max-w-2xl flex-col gap-4">
      <PageHeader title={title} />
      <Card>
        <CardContent>
          <ActionForm action={addTaxonomy.bind(null, kind)} submit={`Add ${noun}`} className="flex items-end gap-3">
            <TextInput label="Name" name="name" required />
          </ActionForm>
        </CardContent>
      </Card>
      {items.length === 0 && <Empty>Nothing added yet.</Empty>}
      {items.map((item) => (
        <div key={item.id} className="flex items-center justify-between rounded-lg border p-3">
          <span className="font-medium">{item.name}</span>
          <span className="flex items-center gap-3">
            <span className="text-muted-foreground text-xs">
              {products.filter((product) => product[noun] === item.name).length} product(s)
            </span>
            <ActionButton variant="ghost" action={removeTaxonomy.bind(null, kind, item.id)}>
              Remove
            </ActionButton>
          </span>
        </div>
      ))}
    </div>
  );
}
