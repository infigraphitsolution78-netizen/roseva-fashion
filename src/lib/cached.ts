import { unstable_cache } from "next/cache";
import { prisma } from "./prisma";
import { Prisma } from "@prisma/client";
import { queryProducts, type ProductQuery } from "./catalog";

// All storefront CMS data is cached via unstable_cache and invalidated by
// revalidateStorefront() (called from adminRoute on every mutation).
// Tags: settings | nav | catalog | banners | products | pages | blog

const REVALIDATE = 300; // 5 min safety net; admin writes expire tags immediately

export const cachedNavItems = () =>
  unstable_cache(
    () =>
      prisma.navigationItem.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: "asc" },
        include: { children: { where: { isActive: true }, orderBy: { sortOrder: "asc" } } },
      }),
    ["nav-items"],
    { tags: ["nav"], revalidate: REVALIDATE }
  )();

export const cachedCategories = () =>
  unstable_cache(
    () =>
      prisma.category.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: "asc" },
        include: { children: { where: { isActive: true }, orderBy: { sortOrder: "asc" } } },
      }),
    ["categories"],
    { tags: ["catalog"], revalidate: REVALIDATE }
  )();

export const cachedCollections = () =>
  unstable_cache(
    () => prisma.collection.findMany({ orderBy: { sortOrder: "asc" } }),
    ["collections"],
    { tags: ["catalog"], revalidate: REVALIDATE }
  )();

export const cachedBanners = (position?: string) =>
  unstable_cache(
    () =>
      prisma.banner.findMany({
        where: { isActive: true, ...(position ? { position } : {}) },
        orderBy: { sortOrder: "asc" },
      }),
    ["banners", position ?? "all"],
    { tags: ["banners"], revalidate: REVALIDATE }
  )();

export const cachedPages = (where?: Prisma.PageWhereInput) =>
  unstable_cache(
    () => prisma.page.findMany({ where, orderBy: { title: "asc" } }),
    ["pages", JSON.stringify(where ?? {})],
    { tags: ["pages"], revalidate: REVALIDATE }
  )();

// Product listing queries — cache key includes the serialised query so each
// filter/sort/page combination gets its own entry.
export function cachedProducts(q: ProductQuery) {
  return unstable_cache(
    () => queryProducts(q),
    ["products", JSON.stringify(q)],
    { tags: ["products"], revalidate: REVALIDATE }
  )();
}
