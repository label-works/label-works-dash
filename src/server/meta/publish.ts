import "server-only";

import { graph } from "./graph";

export async function publishToFacebook(pageId: string, token: string, message: string, imageUrl?: string) {
  if (imageUrl) {
    return graph(`${pageId}/photos`, { access_token: token, url: imageUrl, caption: message }, "POST");
  }
  return graph(`${pageId}/feed`, { access_token: token, message }, "POST");
}

/** Instagram publishing is two steps: create a media container, wait until Meta processes it, then publish. */
export async function publishToInstagram(igId: string, token: string, caption: string, imageUrl: string) {
  const container = await graph<{ id: string }>(
    `${igId}/media`,
    { access_token: token, image_url: imageUrl, caption },
    "POST",
  );
  for (let attempt = 0; attempt < 15; attempt++) {
    const { status_code } = await graph<{ status_code: string }>(container.id, {
      access_token: token,
      fields: "status_code",
    });
    if (status_code === "FINISHED") {
      return graph(`${igId}/media_publish`, { access_token: token, creation_id: container.id }, "POST");
    }
    if (status_code === "ERROR" || status_code === "EXPIRED") break;
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
  throw new Error("Instagram could not process the image.");
}
