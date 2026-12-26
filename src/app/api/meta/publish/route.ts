import { z } from "zod";

import type { PublishResult } from "@/lib/redux/slices/social-slice";
import { getActiveUser } from "@/server/auth/session";
import { getPageWithToken } from "@/server/meta/accounts";
import { publishToFacebook, publishToInstagram } from "@/server/meta/publish";

const schema = z
  .object({
    pageId: z.string().regex(/^\d+$/),
    platforms: z.array(z.enum(["facebook", "instagram"])).min(1),
    message: z.string().max(2200),
    imageUrl: z.url({ protocol: /^https$/ }).optional(),
  })
  .refine((v) => v.message.trim() || v.imageUrl, "Write a message or add an image URL.")
  .refine((v) => !v.platforms.includes("instagram") || v.imageUrl, "Instagram requires an image.");

export async function POST(request: Request) {
  const user = await getActiveUser();
  if (!user) return Response.json({ error: "Please sign in." }, { status: 401 });

  const input = schema.safeParse(await request.json().catch(() => null));
  if (!input.success) return Response.json({ error: input.error.issues[0]?.message }, { status: 400 });

  const { pageId, platforms, message, imageUrl } = input.data;
  const page = await getPageWithToken(user.uid, pageId);
  if (!page) return Response.json({ error: "Page is not connected." }, { status: 404 });

  const results: PublishResult[] = await Promise.all(
    [...new Set(platforms)].map(async (platform) => {
      try {
        if (platform === "facebook") {
          await publishToFacebook(page.id, page.token, message, imageUrl);
        } else {
          if (!page.instagram) throw new Error("No Instagram business account is linked to this Page.");
          await publishToInstagram(page.instagram.id, page.token, message, imageUrl as string);
        }
        return { platform, ok: true };
      } catch (error) {
        return { platform, ok: false, error: error instanceof Error ? error.message : "Publishing failed." };
      }
    }),
  );
  return Response.json({ results });
}
