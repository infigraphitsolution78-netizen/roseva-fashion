import { createHash } from "crypto";

// Cloudinary signed upload. Returns null when not configured so callers can
// fall back to local storage.
export function cloudinaryConfigured(): boolean {
  return !!(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);
}

function sign(params: Record<string, string>, secret: string): string {
  const toSign = Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join("&") + secret;
  return createHash("sha1").update(toSign).digest("hex");
}

export async function uploadToCloudinary(
  file: File,
  folder: string,
  opts: { publicId?: string; resourceType?: "image" | "video" | "auto" } = {}
): Promise<{ url: string; publicId: string } | null> {
  const cloud = process.env.CLOUDINARY_CLOUD_NAME!;
  const key = process.env.CLOUDINARY_API_KEY!;
  const secret = process.env.CLOUDINARY_API_SECRET!;
  const resourceType = opts.resourceType ?? (file.type.startsWith("video/") ? "video" : "image");

  const timestamp = Math.floor(Date.now() / 1000).toString();
  const publicId = opts.publicId ?? `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  const params: Record<string, string> = { folder, public_id: publicId, timestamp };
  const signature = sign(params, secret);

  const form = new FormData();
  form.set("file", file);
  form.set("api_key", key);
  form.set("timestamp", timestamp);
  form.set("public_id", publicId);
  form.set("folder", folder);
  form.set("signature", signature);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/${resourceType}/upload`, {
    method: "POST",
    body: form,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Cloudinary upload failed: ${res.status} ${text.slice(0, 200)}`);
  }
  const data = (await res.json()) as { secure_url: string; public_id: string };
  return { url: data.secure_url, publicId: data.public_id };
}

export async function deleteFromCloudinary(publicId: string, resourceType: "image" | "video" | "raw" = "image"): Promise<void> {
  const cloud = process.env.CLOUDINARY_CLOUD_NAME;
  const key = process.env.CLOUDINARY_API_KEY;
  const secret = process.env.CLOUDINARY_API_SECRET;
  if (!cloud || !key || !secret) return;
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const toDelete = `public_id=${publicId}&timestamp=${timestamp}`;
  const signature = createHash("sha1").update(toDelete + secret).digest("hex");
  const form = new FormData();
  form.set("public_id", publicId);
  form.set("timestamp", timestamp);
  form.set("api_key", key);
  form.set("signature", signature);
  await fetch(`https://api.cloudinary.com/v1_1/${cloud}/${resourceType}/destroy`, { method: "POST", body: form }).catch(() => {});
}
