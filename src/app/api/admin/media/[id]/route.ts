import { prisma } from "@/lib/prisma";
import { adminRoute, ok, fail, logActivity, readJson } from "@/lib/admin-api";
import { deleteFromStorage } from "@/lib/supabase-storage";

export const PUT = adminRoute("media", async (req, session, ctx) => {
  const { id } = await ctx.params;
  const b = await readJson(req);
  const data: Record<string, unknown> = {};
  if (b.alt !== undefined) data.alt = b.alt || null;
  if (b.name !== undefined) data.name = b.name;
  if (b.folder !== undefined) data.folder = b.folder;
  const asset = await prisma.mediaAsset.update({ where: { id }, data });
  void logActivity(session.adminId, "update", "media", id);
  return ok(asset);
});

export const DELETE = adminRoute("media", async (_req, session, ctx) => {
  const { id } = await ctx.params;
  const asset = await prisma.mediaAsset.findUnique({ where: { id } });
  const refs = await prisma.productImage.count({ where: { url: asset?.url } }) +
    await prisma.banner.count({ where: { OR: [{ image: asset?.url }, { mobileImage: asset?.url }] } }) +
    await prisma.category.count({ where: { OR: [{ image: asset?.url }, { bannerImage: asset?.url }, { mobileImage: asset?.url }] } });
  if (refs > 0) return fail(`This file is used in ${refs} place(s). Remove those references first.`);
  if (asset?.publicId) await deleteFromStorage(asset.publicId);
  await prisma.mediaAsset.delete({ where: { id } });
  void logActivity(session.adminId, "delete", "media", id);
  return ok({ deleted: true });
});
