import { prisma } from "@/lib/prisma";
import { adminRoute, ok, fail, logActivity, readJson } from "@/lib/admin-api";
import { Prisma } from "@prisma/client";

export const GET = adminRoute("products", async (req) => {
  const sp = req.nextUrl.searchParams;
  const q = sp.get("q") ?? "";
  const status = sp.get("status");
  const stock = sp.get("stock"); // "out" | "low" | "in"
  const categorySlug = sp.get("category");
  const page = Math.max(1, Number(sp.get("page")) || 1);
  const limit = Math.min(100, Number(sp.get("limit")) || 20);

  // Resolve category slug → id set including subcategories
  let catIds: string[] | null = null;
  if (categorySlug) {
    const cat = await prisma.category.findUnique({ where: { slug: categorySlug }, include: { children: true } });
    if (!cat) return { products: [], total: 0, page: 1, pages: 1 };
    catIds = [cat.id, ...cat.children.map((ch) => ch.id)];
  }

  const where: Prisma.ProductWhereInput = {
    ...(status ? { status: status as never } : {}),
    ...(catIds ? { OR: [{ categoryId: { in: catIds } }, { subcategoryId: { in: catIds } }] } : {}),
    ...(stock === "out" ? { variants: { every: { stock: { lte: 0 } } } }
      : stock === "in" ? { variants: { some: { stock: { gt: 0 } } } }
      : stock === "low" ? { variants: { some: { stock: { gt: 0, lte: 5 } } } }
      : {}),
    ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { sku: { contains: q, mode: "insensitive" } }] } : {}),
  };
  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where, orderBy: { createdAt: "desc" }, skip: (page - 1) * limit, take: limit,
      include: { category: { select: { name: true } }, images: { take: 1, orderBy: { sortOrder: "asc" } }, variants: { select: { stock: true } } },
    }),
    prisma.product.count({ where }),
  ]);
  return { products, total, page, pages: Math.ceil(total / limit) || 1 };
});

export const POST = adminRoute("products", async (req, session) => {
  const b = await readJson(req);
  const name = String(b.name ?? "").trim();
  if (!name) return fail("Name is required");
  let slug = String(b.slug ?? name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  if (!slug) slug = `product-${Date.now()}`;
  const exists = await prisma.product.findUnique({ where: { slug } });
  if (exists) return fail("A product with this slug already exists");
  const product = await prisma.product.create({
    data: {
      name, slug,
      sku: b.sku ? String(b.sku) : null,
      brand: b.brand ? String(b.brand) : null,
      categoryId: b.categoryId ? String(b.categoryId) : null,
      subcategoryId: b.subcategoryId ? String(b.subcategoryId) : null,
      shortDescription: b.shortDescription ? String(b.shortDescription) : null,
      description: b.description ? String(b.description) : null,
      price: Number(b.price) || 0,
      mrp: Number(b.mrp) || Number(b.price) || 0,
      costPrice: b.costPrice != null ? Number(b.costPrice) : null,
      fabric: b.fabric ? String(b.fabric) : null,
      material: b.material ? String(b.material) : null,
      pattern: b.pattern ? String(b.pattern) : null,
      fit: b.fit ? String(b.fit) : null,
      neckType: b.neckType ? String(b.neckType) : null,
      sleeveType: b.sleeveType ? String(b.sleeveType) : null,
      occasion: b.occasion ? String(b.occasion) : null,
      washCare: b.washCare ? String(b.washCare) : null,
      modelDetails: b.modelDetails ? String(b.modelDetails) : null,
      weight: b.weight != null ? Number(b.weight) : null,
      dimensions: b.dimensions ? String(b.dimensions) : null,
      hsnCode: b.hsnCode ? String(b.hsnCode) : null,
      gstRate: b.gstRate != null ? Number(b.gstRate) : null,
      options: (b.options ?? Prisma.JsonNull) as Prisma.InputJsonValue,
      colors: (b.colors ?? Prisma.JsonNull) as Prisma.InputJsonValue,
      tags: (b.tags ?? Prisma.JsonNull) as Prisma.InputJsonValue,
      status: (["draft", "published", "archived"].includes(String(b.status)) ? String(b.status) : "draft") as never,
      isFeatured: !!b.isFeatured, isTrending: !!b.isTrending, isBestSeller: !!b.bestSeller,
      isNewArrival: !!b.isNewArrival, isOnSale: !!b.onSale,
      seoTitle: b.seoTitle ? String(b.seoTitle) : null,
      seoDescription: b.seoDescription ? String(b.seoDescription) : null,
    },
  });
  // collections
  if (Array.isArray(b.collectionIds) && b.collectionIds.length) {
    await prisma.collectionProduct.createMany({
      data: b.collectionIds.map((cid: string) => ({ collectionId: String(cid), productId: product.id })),
      skipDuplicates: true,
    });
  }
  // images + variants
  if (Array.isArray(b.images) && b.images.length) {
    await prisma.productImage.createMany({
      data: b.images.map((im: Record<string, unknown>, i: number) => ({
        productId: product.id, url: String(im.url ?? ""), alt: im.alt ? String(im.alt) : null,
        colorName: im.colorName ? String(im.colorName) : null,
        isPrimary: i === 0, sortOrder: i,
      })).filter((x: { url: string }) => x.url),
    });
  }
  if (Array.isArray(b.variants) && b.variants.length) {
    for (const v of b.variants as Record<string, unknown>[]) {
      if (!v.size && !v.color) continue;
      await prisma.productVariant.create({
        data: {
          productId: product.id,
          size: v.size ? String(v.size) : null,
          color: v.color ? String(v.color) : null,
          sku: v.sku ? String(v.sku) : null,
          price: v.price != null ? Number(v.price) : null,
          stock: Math.max(0, Number(v.stock) || 0),
          imageUrl: v.imageUrl ? String(v.imageUrl) : null,
          isActive: v.isActive !== false,
        },
      }).catch(() => null); // skip duplicate size/color combos
    }
  }
  void logActivity(session.adminId, "create", "product", product.id, { name });
  return ok(product);
});
