import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getFacets, buildProductWhere } from "@/lib/catalog";
import { cachedProducts } from "@/lib/cached";
import { parseProductQuery } from "@/lib/api-utils";
import { toCardData } from "@/lib/storefront-types";
import { ProductBrowser } from "@/components/storefront/product-browser";

export const dynamic = "force-dynamic";

const POPULAR = ["Kurti", "Dress", "Co-ord Set", "Anarkali", "Cotton", "Party Wear", "Jeans", "Ethnic"];

export async function generateMetadata({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }): Promise<Metadata> {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  return { title: q ? `Search: ${q}` : "Search", robots: { index: false } };
}

export default async function SearchPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";

  const initialParams: Record<string, string> = {};
  for (const [k, v] of Object.entries(sp)) {
    if (Array.isArray(v)) { if (v.length) initialParams[k] = v.join(","); }
    else if (v) initialParams[k] = v;
  }
  initialParams.q = q;

  const query = parseProductQuery(new URLSearchParams(initialParams));
  const [result, facets, categories] = await Promise.all([
    cachedProducts({ ...query, limit: 24 }),
    getFacets(buildProductWhere(query)),
    prisma.category.findMany({ where: { isActive: true, parentId: null }, orderBy: { sortOrder: "asc" }, select: { name: true, slug: true } }),
  ]);

  return (
    <>
      {!q && (
        <div className="container-x pb-4 pt-10 text-center md:pt-16">
          <Search size={36} className="mx-auto text-primary" />
          <h1 className="mt-4 font-heading text-[clamp(1.5rem,4vw,2.4rem)] font-medium text-ink">What are you looking for?</h1>
          <p className="mt-2 text-sm text-ink-soft">Search dresses, kurtas, fabrics and more.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {POPULAR.map((t) => (
              <Link key={t} href={`/search?q=${encodeURIComponent(t)}`} className="rounded-full border border-black/10 bg-white px-4 py-1.5 text-xs text-ink transition hover:border-primary hover:text-primary">{t}</Link>
            ))}
          </div>
        </div>
      )}
      <ProductBrowser
        title={q ? `Results for “${q}”` : "Search"}
        breadcrumbs={[{ label: "Search" }]}
        baseQuery={{ q }} initialParams={initialParams}
        facets={facets} categories={categories} showCategoryFilter
        initial={{ products: result.products.map((p) => toCardData(p)), total: result.total, page: result.page, pages: result.pages, limit: result.limit }}
      />
    </>
  );
}
