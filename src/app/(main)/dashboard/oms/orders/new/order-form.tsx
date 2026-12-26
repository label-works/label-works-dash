"use client";

import { useActionState, useEffect, useState } from "react";

import Link from "next/link";

import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { money, TextInput } from "@/components/oms/ui";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";

import { createOrder } from "../../actions";

export interface ProductOption {
  id: string;
  name: string;
  price: number;
  available: number;
}

export interface CustomerOption {
  customerName: string;
  phone: string;
  city: string;
  address: string;
  orders: number;
  returns: number;
}

const NOTE_ID = "instructions";

const NEW_CUSTOMER = { customerName: "", phone: "", city: "", address: "" };

export function OrderForm({ products, customers }: { products: ProductOption[]; customers: CustomerOption[] }) {
  const [state, action, busy] = useActionState(createOrder, null);
  const [rows, setRows] = useState([{ key: 0, productId: products[0].id, qty: 1 }]);
  const [fee, setFee] = useState(200);
  const [customer, setCustomer] = useState(NEW_CUSTOMER);
  const [selected, setSelected] = useState("");
  const [note, setNote] = useState("");
  const known = customers.find((item) => item.phone === selected);

  function choose(phone: string) {
    setSelected(phone);
    const match = customers.find((item) => item.phone === phone);
    if (!match) return setCustomer(NEW_CUSTOMER);
    const { customerName, city, address } = match;
    setCustomer({ customerName, phone, city, address });
  }

  useEffect(() => {
    if (state?.error) toast.error(state.error);
  }, [state]);

  const find = (id: string) => products.find((product) => product.id === id) ?? products[0];
  const subtotal = rows.reduce((sum, row) => sum + find(row.productId).price * row.qty, 0);
  const update = (key: number, change: { productId?: string; qty?: number }) =>
    setRows((current) => current.map((row) => (row.key === key ? { ...row, ...change } : row)));
  // Controlled, so a rejected order keeps what was typed.
  const field = (name: keyof typeof customer) => ({
    name,
    value: customer[name],
    onChange: (e: { target: { value: string } }) => setCustomer({ ...customer, [name]: e.target.value }),
    required: true,
  });

  return (
    <form
      action={action}
      // React clears forms after an action; state above holds the values, so block the reset.
      onReset={(e) => e.preventDefault()}
      className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]"
    >
      <div className="flex flex-col gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Customer</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <label htmlFor="customer" className="text-sm font-medium">
                Select customer
              </label>
              <NativeSelect id="customer" className="w-full" value={selected} onChange={(e) => choose(e.target.value)}>
                <NativeSelectOption value="">+ New customer</NativeSelectOption>
                {customers.map((item) => (
                  <NativeSelectOption key={item.phone} value={item.phone}>
                    {item.customerName} · {item.phone} · {item.city}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
              <p className={`text-xs ${known?.returns ? "text-destructive" : "text-muted-foreground"}`}>
                {known
                  ? `${known.orders} previous order(s), ${known.returns} returned`
                  : "A new customer is saved with this order and appears here next time."}
              </p>
            </div>
            <TextInput label="Name" autoComplete="off" {...field("customerName")} />
            <TextInput label="Phone" type="tel" placeholder="03001234567" autoComplete="off" {...field("phone")} />
            <TextInput label="City" {...field("city")} />
            <div className="sm:col-span-2">
              <TextInput label="Delivery address" placeholder="House, street, area" {...field("address")} />
            </div>
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <label htmlFor={NOTE_ID} className="text-sm font-medium">
                Customer instruction (optional)
              </label>
              <Textarea
                id={NOTE_ID}
                name="instructions"
                maxLength={500}
                placeholder="Call before delivery, gift wrap…"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Items</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {rows.map((row) => {
              const product = find(row.productId);
              return (
                <div key={row.key} className="flex flex-wrap items-start gap-3 rounded-lg border p-3">
                  <div className="min-w-48 flex-1">
                    <NativeSelect
                      name="productId"
                      aria-label="Product"
                      className="w-full"
                      value={row.productId}
                      onChange={(e) => update(row.key, { productId: e.target.value })}
                    >
                      {products.map((option) => (
                        <NativeSelectOption key={option.id} value={option.id}>
                          {option.name}
                        </NativeSelectOption>
                      ))}
                    </NativeSelect>
                    <p
                      className={`mt-1 text-xs ${row.qty > product.available ? "text-destructive" : "text-muted-foreground"}`}
                    >
                      {money(product.price)} each · {product.available} available
                    </p>
                  </div>
                  <Input
                    name="qty"
                    aria-label="Quantity"
                    type="number"
                    min={1}
                    required
                    className="w-20"
                    value={row.qty || ""}
                    onChange={(e) => update(row.key, { qty: Number(e.target.value) })}
                  />
                  <div className="w-24 pt-1.5 text-right font-medium tabular-nums">
                    {money(product.price * row.qty)}
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Remove item"
                    disabled={rows.length === 1}
                    onClick={() => setRows(rows.filter((item) => item.key !== row.key))}
                  >
                    <Trash2 />
                  </Button>
                </div>
              );
            })}
            <Button
              type="button"
              variant="outline"
              className="self-start"
              onClick={() =>
                setRows([...rows, { key: Math.max(...rows.map((r) => r.key)) + 1, productId: products[0].id, qty: 1 }])
              }
            >
              <Plus />
              Add item
            </Button>
          </CardContent>
        </Card>
      </div>
      <Card className="lg:sticky lg:top-16">
        <CardHeader>
          <CardTitle>Order summary</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Subtotal</span>
            <span className="tabular-nums">{money(subtotal)}</span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="deliveryFee" className="text-muted-foreground">
              Delivery fee
            </label>
            <Input
              id="deliveryFee"
              name="deliveryFee"
              type="number"
              min={0}
              className="w-24 text-right"
              value={fee}
              onChange={(e) => setFee(Number(e.target.value))}
            />
          </div>
          <div className="flex justify-between border-t pt-3 text-base font-semibold">
            <span>Total (COD)</span>
            <span className="tabular-nums">{money(subtotal + fee)}</span>
          </div>
        </CardContent>
        <CardFooter className="flex-col gap-2">
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? "Creating…" : "Create order"}
          </Button>
          <Button asChild variant="ghost" className="w-full">
            <Link href="/dashboard/oms/orders">Cancel</Link>
          </Button>
        </CardFooter>
      </Card>
    </form>
  );
}
