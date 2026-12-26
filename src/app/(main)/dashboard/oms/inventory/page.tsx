import type { Metadata } from "next";

import { ActionForm } from "@/components/oms/forms";
import { Empty, PageHeader, TextInput } from "@/components/oms/ui";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldLabel } from "@/components/ui/field";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireStoreUser } from "@/server/oms/page-user";
import { listMovements, listProducts } from "@/server/oms/products";

import { adjustStock } from "../actions";

export const metadata: Metadata = { title: "Inventory · Label Works" };

export default async function Page() {
  const { uid } = await requireStoreUser();
  const [products, movements] = await Promise.all([listProducts(uid), listMovements(uid)]);
  const rows = products.map((product) => {
    const available = product.onHand - product.reserved;
    let status = available <= product.reorderAt ? "Low" : "In stock";
    if (available <= 0) status = "Out of stock";
    return { ...product, available, status };
  });
  const stats = [
    { label: "Products (SKUs)", value: rows.length },
    { label: "Units on hand", value: rows.reduce((sum, row) => sum + row.onHand, 0) },
    { label: "Reserved for orders", value: rows.reduce((sum, row) => sum + row.reserved, 0) },
    { label: "Low or out of stock", value: rows.filter((row) => row.status !== "In stock").length },
  ];

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Inventory" description="Confirmed orders reserve stock. Booking a shipment takes it out." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardHeader>
              <CardDescription>{stat.label}</CardDescription>
              <CardTitle className="text-2xl tabular-nums">{stat.value}</CardTitle>
            </CardHeader>
          </Card>
        ))}
      </div>
      {rows.length ? (
        <div className="rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>SKU</TableHead>
                <TableHead>Product</TableHead>
                <TableHead className="text-right">On hand</TableHead>
                <TableHead className="text-right">Reserved</TableHead>
                <TableHead className="text-right">Available</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="font-mono text-xs">{row.sku}</TableCell>
                  <TableCell className="font-medium">{row.name}</TableCell>
                  <TableCell className="text-right tabular-nums">{row.onHand}</TableCell>
                  <TableCell className="text-right tabular-nums">{row.reserved}</TableCell>
                  <TableCell className="text-right tabular-nums">{row.available}</TableCell>
                  <TableCell>
                    <Badge variant={row.status === "Out of stock" ? "destructive" : "outline"}>{row.status}</Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <Empty>No stock yet. Add products first.</Empty>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Adjust stock</CardTitle>
            <CardDescription>Use a positive number for a purchase, negative for loss or damage.</CardDescription>
          </CardHeader>
          <CardContent>
            <ActionForm action={adjustStock} submit="Update stock">
              <Field className="gap-1.5">
                <FieldLabel htmlFor="productId">Product</FieldLabel>
                <NativeSelect id="productId" name="productId" required>
                  {products.map((product) => (
                    <NativeSelectOption key={product.id} value={product.id}>
                      {product.name}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </Field>
              <TextInput label="Quantity change" name="delta" type="number" required />
              <TextInput label="Reason" name="reason" placeholder="Purchase, damaged, count correction" required />
            </ActionForm>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Recent stock movements</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 text-sm">
            {movements.length === 0 && <p className="text-muted-foreground">No movements yet.</p>}
            {movements.map((movement) => (
              <div key={movement.id} className="flex justify-between gap-3 border-b pb-2">
                <span>
                  {movement.name}
                  <span className="text-muted-foreground block text-xs">{movement.reason}</span>
                </span>
                <span className="font-medium tabular-nums">
                  {movement.delta > 0 ? `+${movement.delta}` : movement.delta}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
