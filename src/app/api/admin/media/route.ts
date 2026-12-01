import { prisma } from "@/lib/prisma";
import { adminRoute, ok, fail, logActivity } from "@/lib/admin-api";
import { storageConfigured, uploadToStorage } from "@/lib/supabase-storage";

const MAX_SIZE = 8 * 1024 * 1024;

export const GET = adminRoute("media", async (req) => {
  const sp = req.nextUrl.searchParams;
  const q = sp.get("q") ?? "";
  const folder = sp.get("folder");
  return prisma.mediaAsset.findMany({
    where: {
      ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { alt: { contains: q, mode: "insensitive" } }] } : {}),
      ...(folder ? { folder } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
});

export const POST = adminRoute("media", async (req, session) => {
  if (!storageConfigured()) return fail("Supabase Storage is not configured", 500);

  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return fail("No file provided");
  if (file.size > MAX_SIZE) return fail("File too large (max 8MB)");
  if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) return fail("Only image/video files allowed");

  const folder = String(form.get("folder") ?? "general").replace(/[^a-z0-9-]/gi, "-") || "general";
  const isVideo = file.type.startsWith("video/");
  const alt = form.get("alt") ? String(form.get("alt")) : null;

  const up = await uploadToStorage(file, `roseva/${folder}`);
  const asset = await prisma.mediaAsset.create({
    data: { url: up.url, publicId: up.path, name: file.name, type: isVideo ? "video" : "image", size: file.size, folder, alt },
  });
  void logActivity(session.adminId, "upload", "media", asset.id, { name: file.name, storage: "supabase" });
  return ok({ id: asset.id, url: up.url });
});
