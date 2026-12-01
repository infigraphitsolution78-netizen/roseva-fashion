import { prisma } from "@/lib/prisma";
import { adminRoute, ok, fail, logActivity, readJson } from "@/lib/admin-api";

export const PUT = adminRoute("navigation", async (req, session, ctx) => {
  const { id } = await ctx.params;
  const b = await readJson(req);
  const data: Record<string, unknown> = {};
  for (const k of ["label","url","location","image"]) if (b[k] !== undefined) data[k] = b[k] === "" ? null : b[k];
  if (b.parentId !== undefined) data.parentId = b.parentId || null;
  if (b.sortOrder !== undefined) data.sortOrder = Number(b.sortOrder) || 0;
  if (b.isActive !== undefined) data.isActive = !!b.isActive;
  const item = await prisma.navigationItem.update({ where: { id }, data });
  void logActivity(session.adminId, "update", "navigation", id);
  return ok(item);
});

export const DELETE = adminRoute("navigation", async (_req, session, ctx) => {
  const { id } = await ctx.params;
  await prisma.navigationItem.delete({ where: { id } });
  void logActivity(session.adminId, "delete", "navigation", id);
  return ok({ deleted: true });
});
