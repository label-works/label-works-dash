"use client";

import { useActionState, useEffect, useState } from "react";

import { Minus, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { money, TextInput } from "@/components/oms/ui";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

import { createSale } from "../actions";

export interface PosProduct {
  id: string;
  name: string;
  sku: string;
  price: number;
  available: number;
  imageUrl: string;
}

export function PosForm({ products }: { products: PosProduct[] }) {
  const [state, action, busy] = useActionState(createSale, null);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [search, setSearch] = useState("");
  const [mode, setMode] = useState<"now" | "later">("now");
  const [fee, setFee] = useState(0);

  useEffect(() => {
    if (state?.error) toast.error(state.error);
    if (state?.ok) {
      toast.success(state.ok);
      setCart({});
      setFee(0);
    }
  }, [state]);

  const lines = products.filter((product) => cart[product.id]);
  const total =
    lines.reduce((sum, product) => sum + product.price * cart[product.id], 0) + (mode === "later" ? fee : 0);
  const visible = products.filter((product) =>
    `${product.name} ${product.sku}`.toLowerCase().includes(search.toLowerCase()),
  );
  const change = (id: string, qty: number) =>
    setCart(({ [id]: _, ...rest }) => (qty > 0 ? { ...rest, [id]: qty } : rest));

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="flex flex-col gap-3">
        <Input
          aria-label="Search products"
          placeholder="Search name or SKU…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((product) => (
            <button
              key={product.id}
              type="button"
              disabled={(cart[product.id] ?? 0) >= product.available}
              onClick={() => change(product.id, (cart[product.id] ?? 0) + 1)}
              className="hover:bg-muted flex cursor-pointer gap-3 rounded-xl border p-3 text-left disabled:cursor-not-allowed disabled:opacity-50"
            >
              {product.imageUrl ? (
                // biome-ignore lint/performance/noImgElement: images come from any store or repo
                <img src={product.imageUrl} alt="" className="size-12 rounded-md border object-cover" />
              ) : (
                <span className="bg-muted size-12 rounded-md border" />
              )}
              <span className="min-w-0">
                <span className="block truncate font-medium">{product.name}</span>
                <span className="block">{money(product.price)}</span>
                <span className="text-muted-foreground block text-xs">{product.available} available</span>
              </span>
            </button>
          ))}
        </div>
      </div>

      <form action={action} onReset={(e) => e.preventDefault()} className="lg:sticky lg:top-16">
        <Card>
          <CardHeader>
            <CardTitle>Sale</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {lines.length === 0 && <p className="text-muted-foreground text-sm">Click a product to add it.</p>}
            {lines.map((product) => (
              <div key={product.id} className="flex items-center gap-2">
                <input type="hidden" name="productId" value={product.id} />
                <input type="hidden" name="qty" value={cart[product.id]} />
                <span className="min-w-0 flex-1 truncate">{product.name}</span>
                <Button
                  type="button"
                  size="icon-sm"
                  variant="outline"
                  aria-label="Less"
                  onClick={() => change(product.id, cart[product.id] - 1)}
                >
                  <Minus />
                </Button>
                <span className="w-6 text-center tabular-nums">{cart[product.id]}</span>
                <Button
                  type="button"
                  size="icon-sm"
                  variant="outline"
                  aria-label="More"
                  disabled={cart[product.id] >= product.available}
                  onClick={() => change(product.id, cart[product.id] + 1)}
                >
                  <Plus />
                </Button>
                <Button
                  type="button"
                  size="icon-sm"
                  variant="ghost"
                  aria-label="Remove"
                  onClick={() => change(product.id, 0)}
                >
                  <Trash2 />
                </Button>
              </div>
            ))}
            <div className="grid grid-cols-2 gap-2 border-t pt-3">
              <Button type="button" variant={mode === "now" ? "default" : "outline"} onClick={() => setMode("now")}>
                Sold now
              </Button>
              <Button type="button" variant={mode === "later" ? "default" : "outline"} onClick={() => setMode("later")}>
                We deliver
              </Button>
            </div>
            <input type="hidden" name="mode" value={mode} />
            <TextInput label={mode === "now" ? "Customer (optional)" : "Customer name"} name="customerName" />
            <TextInput label="Phone" name="phone" type="tel" placeholder="03001234567" />
            {mode === "later" ? (
              <>
                <TextInput label="Address" name="address" />
                <TextInput label="City" name="city" />
                <TextInput
                  label="Delivery fee (Rs)"
                  name="deliveryFee"
                  type="number"
                  min={0}
                  value={fee}
                  onChange={(e) => setFee(Number(e.target.value))}
                />
              </>
            ) : (
              <>
                <input type="hidden" name="address" value="" />
                <input type="hidden" name="city" value="" />
                <input type="hidden" name="deliveryFee" value="0" />
              </>
            )}
            <div className="flex justify-between border-t pt-3 text-base font-semibold">
              <span>Total</span>
              <span className="tabular-nums">{money(total)}</span>
            </div>
          </CardContent>
          <CardFooter>
            <Button type="submit" className="w-full" disabled={busy || !lines.length}>
              {busy ? "Saving…" : mode === "now" ? "Take cash and complete" : "Save for delivery"}
            </Button>
          </CardFooter>
        </Card>
      </form>
    </div>
  );
}
