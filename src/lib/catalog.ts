import { prisma } from "./prisma";
import type { Prisma } from "@prisma/client";

export interface ProductQuery {
  q?: string;
  category?: string; // slug
  subcategory?: string; // slug
  collection?: string; // slug
  sort?: string;
  priceMin?: number;
  priceMax?: number;
  sizes?: string[];
  colors?: string[];
  fabrics?: string[];
  patterns?: string[];
  occasions?: string[];
  fits?: string[];
  minDiscount?: number;
  inStock?: boolean;
  featured?: boolean;
  trending?: boolean;
  bestSeller?: boolean;
  newArrival?: boolean;
  onSale?: boolean;
  ids?: string[];
  page?: number;
  limit?: number;
}

export function buildProductWhere(q: ProductQuery): Prisma.ProductWhereInput {
  const where: Prisma.ProductWhereInput = { status: "published" };
  const and: Prisma.ProductWhereInput[] = [];

  const term = q?.q?.trim();
  if (term) {
    and.push({
      OR: [
        { name: { contains: term, mode: "insensitive" } },
        { shortDescription: { contains: term, mode: "insensitive" } },
        { description: { contains: term, mode: "insensitive" } },
        { fabric: { contains: term, mode: "insensitive" } },
        { material: { contains: term, mode: "insensitive" } },
        { pattern: { contains: term, mode: "insensitive" } },
        { occasion: { contains: term, mode: "insensitive" } },
      ],
    });
  }

  if (q?.category) where.category = { slug: q.category };
  if (q?.subcategory) where.subcategory = { slug: q.subcategory };
  if (q?.collection)
    where.collections = { some: { collection: { slug: q.collection, isActive: true } } };

  if (q?.priceMin !== undefined || q?.priceMax !== undefined) {
    where.price = {};
    if (q.priceMin !== undefined) where.price.gte = q.priceMin;
    if (q.priceMax !== undefined) where.price.lte = q.priceMax;
  }

  if (q?.sizes?.length)
    and.push({ variants: { some: { size: { in: q.sizes }, isActive: true } } });

  if (q?.colors?.length)
    and.push({
      OR: [
        { variants: { some: { color: { in: q.colors, mode: "insensitive" }, isActive: true } } },
        ...q.colors.map((c) => ({
          colors: { array_contains: [{ name: c }] },
        })),
      ],
    });

  if (q?.fabrics?.length) and.push({ fabric: { in: q.fabrics, mode: "insensitive" } });
  if (q?.patterns?.length) and.push({ pattern: { in: q.patterns, mode: "insensitive" } });
  if (q?.occasions?.length) and.push({ occasion: { in: q.occasions, mode: "insensitive" } });
  if (q?.fits?.length) and.push({ fit: { in: q.fits, mode: "insensitive" } });

  if (q?.inStock)
    and.push({
      OR: [
        { stock: { gt: 0 }, variants: { none: {} } },
        { variants: { some: { stock: { gt: 0 }, isActive: true } } },
      ],
    });

  if (q?.featured) where.isFeatured = true;
  if (q?.trending) where.isTrending = true;
  if (q?.bestSeller) where.isBestSeller = true;
  if (q?.newArrival) where.isNewArrival = true;
  if (q?.onSale) where.isOnSale = true;
  if (q?.ids?.length) where.id = { in: q.ids };

  if (and.length) where.AND = and;
  return where;
}

export function buildProductOrder(sort?: string): Prisma.ProductOrderByWithRelationInput[] {
  switch (sort) {
    case "price-asc": return [{ price: "asc" }];
    case "price-desc": return [{ price: "desc" }];
    case "newest": return [{ createdAt: "desc" }];
    case "popular": return [{ ratingAvg: "desc" }, { ratingCount: "desc" }];
    case "bestselling": return [{ soldCount: "desc" }];
    case "discount": return [{ mrp: "desc" }];
    default: return [{ isFeatured: "desc" }, { createdAt: "desc" }];
  }
}

export const productCardInclude = {
  images: { orderBy: { sortOrder: "asc" as const }, take: 2 },
  category: { select: { name: true, slug: true } },
  variants: {
    where: { isActive: true },
    select: { id: true, size: true, color: true, stock: true, price: true, sku: true },
  },
} satisfies Prisma.ProductInclude;

export async function queryProducts(q: ProductQuery) {
  const page = Math.max(1, q.page ?? 1);
  const limit = Math.min(48, Math.max(1, q.limit ?? 12));
  const where = buildProductWhere(q);
  const orderBy = buildProductOrder(q.sort);

  const [total, products] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
      include: productCardInclude,
    }),
  ]);

  let result = products;
  if (q.sort === "discount") {
    result = [...products].sort(
      (a, b) => (b.mrp - b.price) / (b.mrp || 1) - (a.mrp - a.price) / (a.mrp || 1)
    );
  }
  const minDiscount = q.minDiscount ?? 0;
  if (minDiscount > 0) {
    result = result.filter(
      (p) => p.mrp > 0 && (p.mrp - p.price) / p.mrp >= minDiscount / 100
    );
  }

  return { products: result, total, page, pages: Math.max(1, Math.ceil(total / limit)), limit };
}

export async function getProductBySlug(slug: string) {
  return prisma.product.findFirst({
    where: { slug, status: "published" },
    include: {
      images: { orderBy: { sortOrder: "asc" } },
      variants: { where: { isActive: true } },
      category: true,
      subcategory: true,
      collections: { include: { collection: { select: { name: true, slug: true } } } },
      reviews: { where: { status: "approved" }, orderBy: { createdAt: "desc" }, take: 50 },
    },
  });
}

export async function getRelatedProducts(productId: string, categoryId: string | null, limit = 8) {
  return prisma.product.findMany({
    where: {
      status: "published",
      id: { not: productId },
      ...(categoryId ? { categoryId } : {}),
    },
    orderBy: [{ soldCount: "desc" }],
    take: limit,
    include: productCardInclude,
  });
}

export async function getFacets(baseWhere: Prisma.ProductWhereInput) {
  const products = await prisma.product.findMany({
    where: baseWhere,
    select: {
      fabric: true, pattern: true, occasion: true, fit: true, colors: true,
      variants: { where: { isActive: true }, select: { size: true, color: true } },
    },
    take: 500,
  });
  const uniq = (arr: (string | null | undefined)[]) =>
    [...new Set(arr.filter((v): v is string => !!v))].sort();
  const colors = new Set<string>();
  const sizes = new Set<string>();
  for (const p of products) {
    const cols = p.colors as { name?: string }[] | null;
    cols?.forEach((c) => c?.name && colors.add(c.name));
    p.variants.forEach((v) => {
      if (v.color) colors.add(v.color);
      if (v.size) sizes.add(v.size);
    });
  }
  return {
    fabrics: uniq(products.map((p) => p.fabric)),
    patterns: uniq(products.map((p) => p.pattern)),
    occasions: uniq(products.map((p) => p.occasion)),
    fits: uniq(products.map((p) => p.fit)),
    colors: [...colors].sort(),
    sizes: [...sizes].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })),
  };
}

export async function searchSuggest(q: string, limit = 8) {
  const query = q.trim();
  if (query.length < 2) return { products: [], categories: [], collections: [] };
  const [products, categories, collections] = await Promise.all([
    prisma.product.findMany({
      where: {
        status: "published",
        OR: [
          { name: { contains: query, mode: "insensitive" } },
          { fabric: { contains: query, mode: "insensitive" } },
        ],
      },
      take: limit,
      select: {
        id: true, name: true, slug: true, price: true, mrp: true,
        images: { take: 1, orderBy: { sortOrder: "asc" }, select: { url: true } },
      },
    }),
    prisma.category.findMany({
      where: {
        isActive: true,
        OR: [
          { name: { contains: query, mode: "insensitive" } },
          { slug: { contains: query.toLowerCase() } },
        ],
      },
      take: 4,
      select: { name: true, slug: true, image: true },
    }),
    prisma.collection.findMany({
      where: { isActive: true, name: { contains: query, mode: "insensitive" } },
      take: 4,
      select: { name: true, slug: true, image: true },
    }),
  ]);
  return { products, categories, collections };
}
