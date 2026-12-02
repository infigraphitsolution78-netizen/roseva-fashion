import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getFacets, buildProductWhere } from "@/lib/catalog";
import { cachedProducts } from "@/lib/cached";
import { parseProductQuery } from "@/lib/api-utils";
import { toCardData } from "@/lib/storefront-types";
import { ProductBrowser } from "@/components/storefront/product-browser";

export const dynamic = "force-dynamic";

function toRecord(sp: Record<string, string | string[] | undefined>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(sp)) {
    if (Array.isArray(v)) { if (v.length) out[k] = v.join(","); }
    else if (v) out[k] = v;
  }
  return out;
}
function toSearchParams(rec: Record<string, string>): URLSearchParams {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(rec)) sp.set(k, v);
  return sp;
}

export async function generateMetadata({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }): Promise<Metadata> {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  return { title: q ? `Search: ${q}` : "Shop All", description: "Browse the complete ROSÉVA collection — dresses, kurtas, co-ord sets and more." };
}

export default async function ShopPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const rec = toRecord(await searchParams);
  const query = parseProductQuery(toSearchParams(rec));
  const [result, facets, categories] = await Promise.all([
    cachedProducts({ ...query, limit: 24 }),
    getFacets(buildProductWhere(query)),
    prisma.category.findMany({ where: { isActive: true, parentId: null }, orderBy: { sortOrder: "asc" }, select: { name: true, slug: true } }),
  ]);
  return (
    <ProductBrowser
      title={query.q ? `Results for “${query.q}”` : "Shop All"}
      breadcrumbs={[{ label: "Shop All" }]}
      baseQuery={{}} initialParams={rec} facets={facets} categories={categories}
      showCategoryFilter
      initial={{ products: result.products.map((p) => toCardData(p)), total: result.total, page: result.page, pages: result.pages, limit: result.limit }}
    />
  );
}
