import { prisma } from "@/lib/prisma";
import { adminRoute, ok, fail, logActivity, readJson } from "@/lib/admin-api";

export const PUT = adminRoute("banners", async (req, session, ctx) => {
  const { id } = await ctx.params;
  const b = await readJson(req);
  const data: Record<string, unknown> = {};
  for (const k of ["title","subtitle","image","mobileImage","link","linkText","position"]) if (b[k] !== undefined) data[k] = b[k] === "" ? null : b[k];
  if (b.sortOrder !== undefined) data.sortOrder = Number(b.sortOrder) || 0;
  if (b.isActive !== undefined) data.isActive = !!b.isActive;
  const banner = await prisma.banner.update({ where: { id }, data });
  void logActivity(session.adminId, "update", "banner", id);
  return ok(banner);
});

export const DELETE = adminRoute("banners", async (_req, session, ctx) => {
  const { id } = await ctx.params;
  await prisma.banner.delete({ where: { id } });
  void logActivity(session.adminId, "delete", "banner", id);
  return ok({ deleted: true });
});
