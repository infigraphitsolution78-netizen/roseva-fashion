import { prisma } from "@/lib/prisma";
import { adminRoute, ok, fail, logActivity } from "@/lib/admin-api";

export const POST = adminRoute("products", async (_req, session, ctx) => {
  const { id } = await ctx.params;
  const src = await prisma.product.findUnique({
    where: { id },
    include: { images: true, variants: true, collections: true },
  });
  if (!src) return fail("Product not found", 404);
  let slug = `${src.slug}-copy`;
  let n = 2;
  while (await prisma.product.findUnique({ where: { slug } })) { slug = `${src.slug}-copy-${n++}`; }
  const copy = await prisma.product.create({
    data: {
      name: `${src.name} (Copy)`, slug, sku: src.sku ? `${src.sku}-C` : null,
      brand: src.brand, categoryId: src.categoryId, subcategoryId: src.subcategoryId,
      shortDescription: src.shortDescription, description: src.description,
      price: src.price, mrp: src.mrp, costPrice: src.costPrice,
      fabric: src.fabric, material: src.material, pattern: src.pattern, fit: src.fit,
      neckType: src.neckType, sleeveType: src.sleeveType, occasion: src.occasion,
      washCare: src.washCare, modelDetails: src.modelDetails, weight: src.weight,
      dimensions: src.dimensions, hsnCode: src.hsnCode, gstRate: src.gstRate,
      options: src.options === null ? undefined : (src.options as object),
      colors: src.colors === null ? undefined : (src.colors as object),
      tags: src.tags === null ? undefined : (src.tags as object),
      status: "draft",
      isFeatured: src.isFeatured, isTrending: src.isTrending, isBestSeller: src.isBestSeller,
      isNewArrival: src.isNewArrival, isOnSale: src.isOnSale,
      seoTitle: src.seoTitle, seoDescription: src.seoDescription,
      images: { create: src.images.map((i) => ({ url: i.url, alt: i.alt, colorName: i.colorName, isPrimary: i.isPrimary, sortOrder: i.sortOrder })) },
      variants: { create: src.variants.map((v) => ({ size: v.size, color: v.color, sku: v.sku ? `${v.sku}-C` : null, price: v.price, stock: v.stock, imageUrl: v.imageUrl, isActive: v.isActive })) },
      collections: { create: src.collections.map((c) => ({ collectionId: c.collectionId })) },
    },
  });
  void logActivity(session.adminId, "duplicate", "product", copy.id);
  return ok(copy);
});
