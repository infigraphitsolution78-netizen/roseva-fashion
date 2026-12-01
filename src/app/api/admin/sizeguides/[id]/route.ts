import { prisma } from "@/lib/prisma";
import { adminRoute, ok, fail, logActivity, readJson } from "@/lib/admin-api";

export const PUT = adminRoute("sizeguides", async (req, session, ctx) => {
  const { id } = await ctx.params;
  const b = await readJson(req);
  const data: Record<string, unknown> = {};
  if (b.name !== undefined) data.name = b.name;
  if (b.rows !== undefined) data.rows = Array.isArray(b.rows) ? b.rows : [];
  if (b.isActive !== undefined) data.isActive = !!b.isActive;
  if (b.category !== undefined) data.category = b.category || null;
  if (b.isDefault !== undefined) data.isDefault = !!b.isDefault;
  const guide = await prisma.sizeGuide.update({ where: { id }, data });
  void logActivity(session.adminId, "update", "sizeguide", id);
  return ok(guide);
});

export const DELETE = adminRoute("sizeguides", async (_req, session, ctx) => {
  const { id } = await ctx.params;
  await prisma.sizeGuide.delete({ where: { id } });
  void logActivity(session.adminId, "delete", "sizeguide", id);
  return ok({ deleted: true });
});
