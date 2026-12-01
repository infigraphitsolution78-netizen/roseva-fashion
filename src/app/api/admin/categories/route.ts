import { prisma } from "@/lib/prisma";
import { adminRoute, ok, fail, logActivity, readJson } from "@/lib/admin-api";

export const GET = adminRoute("categories", async () => {
  const categories = await prisma.category.findMany({
    orderBy: [{ parentId: "asc" }, { sortOrder: "asc" }],
    include: { children: { orderBy: { sortOrder: "asc" } }, _count: { select: { products: true } } },
  });
  return categories;
});

export const POST = adminRoute("categories", async (req, session) => {
  const b = await readJson(req);
  const name = String(b.name ?? "").trim();
  if (!name) return fail("Name is required");
  let slug = String(b.slug ?? name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  if (!slug) slug = `cat-${Date.now()}`;
  if (await prisma.category.findUnique({ where: { slug } })) return fail("Slug already exists");
  const cat = await prisma.category.create({
    data: {
      name, slug,
      description: b.description ? String(b.description) : null,
      image: b.image ? String(b.image) : null,
      mobileImage: b.mobileImage ? String(b.mobileImage) : null,
      bannerImage: b.bannerImage ? String(b.bannerImage) : null,
      parentId: b.parentId ? String(b.parentId) : null,
      sortOrder: Number(b.sortOrder) || 0,
      isActive: b.isActive !== false,
      isFeatured: !!b.isFeatured,
      seoTitle: b.seoTitle ? String(b.seoTitle) : null,
      seoDescription: b.seoDescription ? String(b.seoDescription) : null,
    },
  });
  void logActivity(session.adminId, "create", "category", cat.id);
  return ok(cat);
});
