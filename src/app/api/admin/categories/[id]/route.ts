import { prisma } from "@/lib/prisma";
import { adminRoute, ok, fail, logActivity, readJson } from "@/lib/admin-api";

export const PUT = adminRoute("categories", async (req, session, ctx) => {
  const { id } = await ctx.params;
  const b = await readJson(req);
  const data: Record<string, unknown> = {};
  for (const k of ["name","description","image","mobileImage","bannerImage","seoTitle","seoDescription"]) {
    if (b[k] !== undefined) data[k] = b[k] === "" ? null : b[k];
  }
  if (b.slug !== undefined) {
    const slug = String(b.slug).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    const dup = await prisma.category.findFirst({ where: { slug, NOT: { id } } });
    if (dup) return fail("Slug already exists");
    data.slug = slug;
  }
  if (b.parentId !== undefined) data.parentId = b.parentId || null;
  if (b.sortOrder !== undefined) data.sortOrder = Number(b.sortOrder) || 0;
  if (b.isActive !== undefined) data.isActive = !!b.isActive;
  if (b.isFeatured !== undefined) data.isFeatured = !!b.isFeatured;
  const cat = await prisma.category.update({ where: { id }, data });
  void logActivity(session.adminId, "update", "category", id);
  return ok(cat);
});

export const DELETE = adminRoute("categories", async (_req, session, ctx) => {
  const { id } = await ctx.params;
  const count = await prisma.product.count({ where: { OR: [{ categoryId: id }, { subcategoryId: id }] } });
  if (count > 0) return fail(`Cannot delete: ${count} products use this category. Reassign them first.`);
  await prisma.category.delete({ where: { id } });
  void logActivity(session.adminId, "delete", "category", id);
  return ok({ deleted: true });
});
