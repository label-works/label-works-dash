import { z } from "zod";

import { normalizePhone } from "@/lib/phone";
import { isAdminConfigured } from "@/server/firebase-admin";
import { placeWebsiteOrder } from "@/server/site";

const schema = z.object({
  customerName: z.string().trim().min(3, "Enter your name").max(80),
  phone: z.string().max(20),
  city: z.string().trim().min(2, "Enter your city").max(60),
  address: z.string().trim().min(10, "Enter your full address").max(300),
  instructions: z.string().trim().max(300).default(""),
  items: z
    .array(z.object({ slug: z.string().min(1).max(200), qty: z.number().int().min(1).max(20) }))
    .min(1, "Your cart is empty")
    .max(30),
});

/** Public: the website's server posts checkout orders here. */
export async function POST(request: Request, { params }: { params: Promise<{ siteId: string }> }) {
  if (!isAdminConfigured) return Response.json({ error: "Not configured." }, { status: 503 });
  const input = schema.safeParse(await request.json().catch(() => null));
  if (!input.success) return Response.json({ error: input.error.issues[0].message }, { status: 400 });
  const phone = normalizePhone(input.data.phone);
  if (!phone) return Response.json({ error: "Enter a valid phone number." }, { status: 400 });
  try {
    return Response.json(await placeWebsiteOrder((await params).siteId, { ...input.data, phone }));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not place the order.";
    return Response.json({ error: message }, { status: 409 });
  }
}
