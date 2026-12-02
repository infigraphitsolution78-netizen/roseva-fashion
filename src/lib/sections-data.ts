import { prisma } from "./prisma";
import { cachedBanners, cachedCategories, cachedCollections, cachedProducts } from "./cached";
import { queryProducts, type ProductQuery } from "./catalog";

// Resolve a homepage/page section's product source into a ProductQuery
export function sectionToQuery(content: unknown): ProductQuery {
  const c = (content ?? {}) as Record<string, unknown>;
  const count = typeof c.count === "number" ? c.count : 10;
  const base: ProductQuery = { limit: Math.min(count, 24) };

  if (typeof c.collection === "string") base.collection = c.collection;
  if (typeof c.category === "string") base.category = c.category;
  if (typeof c.subcategory === "string") base.subcategory = c.subcategory;
  if (Array.isArray(c.ids)) base.ids = c.ids as string[];
  if (c.source === "flag" && typeof c.flag === "string") {
    const flag = c.flag as "newArrival" | "trending" | "bestSeller";
    if (flag === "newArrival") base.newArrival = true;
    if (flag === "trending") base.trending = true;
    if (flag === "bestSeller") base.bestSeller = true;
  }
  if (c.source === "priceMax" && typeof c.priceMax === "number") {
    base.priceMax = c.priceMax;
  }
  if (c.source === "bestSeller" || c.source === "bestseller") base.bestSeller = true;
  if (c.source === "featured") base.featured = true;
  if (c.source === "sale" || c.source === "onSale") base.onSale = true;
  if (c.source === "new" || c.source === "newArrival") base.newArrival = true;
  if (c.source === "trending") base.trending = true;
  if (c.onSale === true) base.onSale = true;
  if (c.inStock === true) base.inStock = true;
  return base;
}

export async function productsForSection(content: unknown) {
  const q = sectionToQuery(content);
  // priceMax sections should show products *up to* the price, sorted by price desc for appeal
  if ((content as Record<string, unknown> | null)?.source === "priceMax") {
    q.sort = "price-desc";
  }
  const { products } = await cachedProducts(q);
  return products;
}

export async function categoriesForSection(content: unknown) {
  const c = (content ?? {}) as Record<string, unknown>;
  const all = await cachedCategories();
  if (Array.isArray(c.categorySlugs) && c.categorySlugs.length) {
    const wanted = new Set(c.categorySlugs as string[]);
    return all.filter((cat) => wanted.has(cat.slug));
  }
  const parents = all.filter((cat) => cat.parentId === null);
  const featured = parents.filter((cat) => cat.isFeatured);
  // Default: all eligible active parent categories (carousel shows them all).
  // Featured-only pool is used only when admin explicitly limits via count.
  const pool = parents;
  void featured;
  return pool.slice(0, typeof c.count === "number" ? c.count : pool.length || 8);
}

export async function collectionsForSection(_content: unknown) {
  const all = await cachedCollections();
  return all.filter((col) => col.isActive).slice(0, 8);
}

export async function bannersForSection(position: string) {
  const all = await cachedBanners(position);
  return all;
}
