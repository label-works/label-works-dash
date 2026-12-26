import { Repeater } from "@/components/oms/repeater";
import { TextInput } from "@/components/oms/ui";
import { Field, FieldLabel } from "@/components/ui/field";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import type { Product } from "@/lib/oms/types";

export interface ProductChoices {
  categories: string[];
  brands: string[];
}

function Choice({
  label,
  name,
  options,
  value = "",
}: {
  label: string;
  name: string;
  options: string[];
  value?: string;
}) {
  // Keep a saved value selectable even if it was later removed from the list.
  const all = value && !options.includes(value) ? [value, ...options] : options;
  return (
    <Field className="gap-1.5">
      <FieldLabel htmlFor={name}>{label}</FieldLabel>
      <NativeSelect id={name} name={name} className="w-full" defaultValue={value}>
        <NativeSelectOption value="">None</NativeSelectOption>
        {all.map((option) => (
          <NativeSelectOption key={option} value={option}>
            {option}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </Field>
  );
}

export function ProductFields({ product, choices }: { product?: Product; choices: ProductChoices }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <TextInput label="Name" name="name" defaultValue={product?.name} required />
      <Choice label="Category" name="category" options={choices.categories} value={product?.category} />
      <Choice label="Brand" name="brand" options={choices.brands} value={product?.brand} />
      <TextInput label="SKU" name="sku" defaultValue={product?.sku} required />
      <TextInput
        label="Price (Rs)"
        name="price"
        type="number"
        min={0}
        step="any"
        defaultValue={product?.price}
        required
      />
      <TextInput label="Cost (Rs)" name="cost" type="number" min={0} step="any" defaultValue={product?.cost ?? 0} />
      {!product && <TextInput label="Opening stock" name="onHand" type="number" min={0} defaultValue={0} />}
      <TextInput label="Low stock at" name="reorderAt" type="number" min={0} defaultValue={product?.reorderAt ?? 5} />
      <TextInput
        label="Image URL"
        name="imageUrl"
        type="url"
        placeholder="https://…"
        defaultValue={product?.imageUrl}
      />
      <TextInput label="Image alt text" name="imageAlt" defaultValue={product?.imageAlt} />
      <TextInput label="URL slug" name="slug" placeholder="made from the name" defaultValue={product?.slug} />
      <TextInput label="SEO title" name="seoTitle" maxLength={70} defaultValue={product?.seoTitle} />
      <TextInput label="SEO description" name="seoDescription" maxLength={160} defaultValue={product?.seoDescription} />
      <Field className="gap-1.5 md:col-span-2">
        <FieldLabel htmlFor="description">Description</FieldLabel>
        <Textarea id="description" name="description" rows={3} defaultValue={product?.description} />
      </Field>
      <div className="md:col-span-2">
        <Repeater
          name="sections"
          label="Description sections (shown on the website)"
          titleKey="heading"
          textKey="body"
          titleLabel="Heading, e.g. Fabric and care"
          textLabel="Text"
          initial={product?.sections}
        />
      </div>
      <div className="md:col-span-2">
        <Repeater
          name="faqs"
          label="Questions and answers (helps search and AI answers)"
          titleKey="question"
          textKey="answer"
          titleLabel="Question"
          textLabel="Short, direct answer"
          initial={product?.faqs}
        />
      </div>
      <label className="flex items-center gap-2 text-sm font-medium md:col-span-2">
        <input
          type="checkbox"
          name="published"
          value="yes"
          defaultChecked={product?.published}
          className="accent-primary size-4"
        />
        Show this product on the website
      </label>
    </div>
  );
}
