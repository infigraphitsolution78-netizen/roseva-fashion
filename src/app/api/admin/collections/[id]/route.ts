import { prisma } from "@/lib/prisma";
import { adminRoute, ok, fail, logActivity, readJson } from "@/lib/admin-api";

export const GET = adminRoute("collections", async (_req, _s, ctx) => {
  const { id } = await ctx.params;
  const col = await prisma.collection.findUnique({ where: { id }, include: { products: { include: { product: { select: { id: true, name: true, price: true, images: { take: 1 } } } } } } });
  if (!col) return fail("Not found", 404);
  return col;
});

export const PUT = adminRoute("collections", async (req, session, ctx) => {
  const { id } = await ctx.params;
  const b = await readJson(req);
  const data: Record<string, unknown> = {};
  for (const k of ["name","description","image"]) if (b[k] !== undefined) data[k] = b[k] === "" ? null : b[k];
  if (b.slug !== undefined) {
    const slug = String(b.slug).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    const dup = await prisma.collection.findFirst({ where: { slug, NOT: { id } } });
    if (dup) return fail("Slug already exists");
    data.slug = slug;
  }
  if (b.sortOrder !== undefined) data.sortOrder = Number(b.sortOrder) || 0;
  if (b.isActive !== undefined) data.isActive = !!b.isActive;
  if (b.type !== undefined) data.type = b.type === "rule" ? "rule" : "manual";
  if (b.rule !== undefined) data.rule = b.rule ?? null;
  const col = await prisma.collection.update({ where: { id }, data });
  void logActivity(session.adminId, "update", "collection", id);
  return ok(col);
});

export const DELETE = adminRoute("collections", async (_req, session, ctx) => {
  const { id } = await ctx.params;
  await prisma.collection.delete({ where: { id } });
  void logActivity(session.adminId, "delete", "collection", id);
  return ok({ deleted: true });
});
