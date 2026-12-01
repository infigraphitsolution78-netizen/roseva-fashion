import { prisma } from "@/lib/prisma";
import { adminRoute, ok, fail, logActivity, readJson } from "@/lib/admin-api";
import { Prisma } from "@prisma/client";

export const GET = adminRoute("products", async (_req, _s, ctx) => {
  const { id } = await ctx.params;
  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      images: { orderBy: { sortOrder: "asc" } },
      variants: { orderBy: [{ size: "asc" }, { color: "asc" }] },
      collections: { include: { collection: { select: { id: true, name: true } } } },
    },
  });
  if (!product) return fail("Product not found", 404);
  return product;
});

export const PUT = adminRoute("products", async (req, session, ctx) => {
  const { id } = await ctx.params;
  const b = await readJson(req);
  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) return fail("Product not found", 404);

  const data: Prisma.ProductUpdateInput = {};
  const rec = data as Record<string, unknown>;
  for (const k of ["name","brand","shortDescription","description","fabric","material","pattern","fit","neckType","sleeveType","occasion","washCare","modelDetails","dimensions","hsnCode","seoTitle","seoDescription","sku"]) {
    if (b[k] !== undefined) rec[k] = b[k] === "" ? null : b[k];
  }
  for (const k of ["price","mrp","costPrice","weight","gstRate"]) {
    if (b[k] !== undefined && b[k] !== "" && b[k] !== null) rec[k] = Number(b[k]);
  }
  for (const k of ["isFeatured","isTrending","isBestSeller","isNewArrival","isOnSale"]) {
    if (b[k] !== undefined) rec[k] = !!b[k];
  }
  if (b.slug !== undefined) {
    const slug = String(b.slug).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || existing.slug;
    const dup = await prisma.product.findFirst({ where: { slug, NOT: { id } } });
    if (dup) return fail("Slug already in use");
    data.slug = slug;
  }
  if (b.sku) {
    const dup = await prisma.product.findFirst({ where: { sku: String(b.sku), NOT: { id } } });
    if (dup) return fail("SKU already in use");
  }
  if (b.categoryId !== undefined) data.category = b.categoryId ? { connect: { id: String(b.categoryId) } } : { disconnect: true };
  if (b.subcategoryId !== undefined) data.subcategory = b.subcategoryId ? { connect: { id: String(b.subcategoryId) } } : { disconnect: true };
  if (b.status !== undefined) {
    data.status = b.status as never;
  }
  for (const k of ["options","colors","tags"]) if (b[k] !== undefined) rec[k] = b[k] ?? Prisma.JsonNull;

  const product = await prisma.product.update({ where: { id }, data });

  if (Array.isArray(b.collectionIds)) {
    await prisma.collectionProduct.deleteMany({ where: { productId: id } });
    if (b.collectionIds.length) {
      await prisma.collectionProduct.createMany({
        data: b.collectionIds.map((cid: string) => ({ collectionId: String(cid), productId: id })),
        skipDuplicates: true,
      });
    }
  }
  // images sync (replace all)
  if (Array.isArray(b.images)) {
    await prisma.productImage.deleteMany({ where: { productId: id } });
    const imgs = (b.images as Record<string, unknown>[]).filter((im) => im.url);
    if (imgs.length) {
      await prisma.productImage.createMany({
        data: imgs.map((im, i) => ({
          productId: id, url: String(im.url), alt: im.alt ? String(im.alt) : null,
          colorName: im.colorName ? String(im.colorName) : null,
          isPrimary: i === 0, sortOrder: i,
        })),
      });
    }
  }
  // variants sync (replace all)
  if (Array.isArray(b.variants)) {
    await prisma.productVariant.deleteMany({ where: { productId: id } });
    for (const v of b.variants as Record<string, unknown>[]) {
      if (!v.size && !v.color) continue;
      await prisma.productVariant.create({
        data: {
          productId: id,
          size: v.size ? String(v.size) : null,
          color: v.color ? String(v.color) : null,
          sku: v.sku ? String(v.sku) : null,
          price: v.price != null ? Number(v.price) : null,
          stock: Math.max(0, Number(v.stock) || 0),
          imageUrl: v.imageUrl ? String(v.imageUrl) : null,
          isActive: v.isActive !== false,
        },
      }).catch(() => null);
    }
  }
  void logActivity(session.adminId, "update", "product", id);
  return ok(product);
});

export const DELETE = adminRoute("products", async (_req, session, ctx) => {
  const { id } = await ctx.params;
  await prisma.product.delete({ where: { id } });
  void logActivity(session.adminId, "delete", "product", id);
  return ok({ deleted: true });
});
