"use client";

import { ActionForm } from "@/components/oms/forms";
import { TextInput } from "@/components/oms/ui";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { ACCENTS, type SiteSettings } from "@/lib/site";

import { saveWebsite } from "./actions";

function Area({ label, name, value, rows = 3 }: { label: string; name: string; value: string; rows?: number }) {
  return (
    <Field className="gap-1.5">
      <FieldLabel htmlFor={name}>{label}</FieldLabel>
      <Textarea id={name} name={name} rows={rows} defaultValue={value} />
    </Field>
  );
}

function Check({ label, name, checked }: { label: string; name: string; checked: boolean }) {
  return (
    <label className="flex items-center gap-2 text-sm font-medium">
      <input type="checkbox" name={name} value="yes" defaultChecked={checked} className="accent-primary size-4" />
      {label}
    </label>
  );
}

function Block({ title, hint, children }: { title: string; hint: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{hint}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">{children}</CardContent>
    </Card>
  );
}

export function WebsiteForm({ settings }: { settings: SiteSettings }) {
  return (
    <ActionForm action={saveWebsite} submit="Save website content" keepValues>
      <Block title="Store" hint="Name, contact and whether the website is live.">
        <Check label="Website is published" name="enabled" checked={settings.enabled} />
        <TextInput label="Store name" name="storeName" defaultValue={settings.storeName} required />
        <TextInput label="Tagline" name="tagline" defaultValue={settings.tagline} />
        <TextInput label="Logo image URL (https)" name="logoUrl" type="url" defaultValue={settings.logoUrl} />
        <TextInput label="Announcement bar text" name="announcement" defaultValue={settings.announcement} />
        <TextInput
          label="WhatsApp number (customer support)"
          name="whatsapp"
          defaultValue={settings.whatsapp}
          placeholder="03001234567"
        />
        <Check label="Show floating WhatsApp support button" name="whatsappButton" checked={settings.whatsappButton} />
        <TextInput label="Email" name="email" type="email" defaultValue={settings.email} />
        <TextInput label="Address" name="address" defaultValue={settings.address} />
        <Area
          label="Delivery and returns (shown on product pages)"
          name="delivery"
          value={settings.delivery}
          rows={4}
        />
      </Block>
      <Block title="Look and wording" hint="Colour, labels and footer.">
        <Field className="gap-1.5">
          <FieldLabel htmlFor="accent">Theme colour</FieldLabel>
          <select
            id="accent"
            name="accent"
            defaultValue={settings.accent}
            className="border-input bg-background h-9 rounded-md border px-2 text-sm capitalize"
          >
            {ACCENTS.map((accent) => (
              <option key={accent} value={accent}>
                {accent}
              </option>
            ))}
          </select>
        </Field>
        <TextInput label="Add to cart button text" name="cartButtonText" defaultValue={settings.cartButtonText} />
        <TextInput
          label="Delivery charges (Rs)"
          name="deliveryFee"
          type="number"
          min={0}
          defaultValue={settings.deliveryFee}
        />
        <TextInput
          label="Free delivery from (Rs, 0 = never)"
          name="freeDeliveryAbove"
          type="number"
          min={0}
          defaultValue={settings.freeDeliveryAbove}
        />
        <TextInput label="Products page heading" name="productsTitle" defaultValue={settings.productsTitle} />
        <Area label="Products page intro" name="productsIntro" value={settings.productsIntro} />
        <Area label="Footer text" name="footerText" value={settings.footerText} />
        <TextInput label="Facebook page link" name="facebookUrl" type="url" defaultValue={settings.facebookUrl} />
        <TextInput label="Instagram link" name="instagramUrl" type="url" defaultValue={settings.instagramUrl} />
        <TextInput label="TikTok link" name="tiktokUrl" type="url" defaultValue={settings.tiktokUrl} />
      </Block>
      <Block title="Search and AI (SEO, AEO, GEO)" hint="How search engines and AI assistants describe your store.">
        <TextInput
          label="Search title (up to 70 characters)"
          name="seoTitle"
          maxLength={70}
          defaultValue={settings.seoTitle}
        />
        <TextInput
          label="Search description (up to 160)"
          name="seoDescription"
          maxLength={160}
          defaultValue={settings.seoDescription}
        />
        <Check label="Let AI assistants read the website" name="allowAiCrawlers" checked={settings.allowAiCrawlers} />
      </Block>
    </ActionForm>
  );
}
