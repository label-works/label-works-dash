"use client";

import { type ReactNode, useState } from "react";

import { ActionButton, ActionForm } from "@/components/oms/forms";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import type { Product } from "@/lib/oms/types";

import { createProduct, deleteProduct, updateProduct } from "../actions";
import { type ProductChoices, ProductFields } from "./product-fields";

/** Right side panel for adding a product, or editing the one passed in. */
export function ProductSheet({
  product,
  choices,
  children,
}: {
  product?: Product;
  choices: ProductChoices;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{children ?? <Button>Add product</Button>}</SheetTrigger>
      <SheetContent className="w-full overflow-y-auto data-[side=right]:sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>{product ? "Edit product" : "Add product"}</SheetTitle>
          <SheetDescription>
            {product ? `On hand ${product.onHand}, reserved ${product.reserved}` : "Details, image link and SEO."}
          </SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-4 px-4 pb-6">
          <ActionForm
            action={product ? updateProduct.bind(null, product.id) : createProduct}
            submit={product ? "Save changes" : "Add product"}
            onSuccess={close}
            keepValues
          >
            <ProductFields product={product} choices={choices} />
          </ActionForm>
          {product && (
            <ActionButton
              variant="destructive"
              className="self-start"
              action={async () => {
                const result = await deleteProduct(product.id);
                if (!result?.error) close();
                return result;
              }}
            >
              Delete product
            </ActionButton>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
