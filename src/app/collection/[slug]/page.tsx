import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getFacets, buildProductWhere } from "@/lib/catalog";
import { cachedProducts } from "@/lib/cached";
import { parseProductQuery } from "@/lib/api-utils";
import { toCardData } from "@/lib/storefront-types";
import { ProductBrowser } from "@/components/storefront/product-browser";

export const dynamic = "force-dynamic";

async function getCollection(slug: string) {
  return prisma.collection.findFirst({ where: { slug, isActive: true } });
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = await getCollection(slug);
  if (!c) return {};
  return { title: c.name, description: c.description?.slice(0, 160) };
}

export default async function CollectionPage({ params, searchParams }: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const collection = await getCollection(slug);
  if (!collection) notFound();

  const initialParams: Record<string, string> = {};
  for (const [k, v] of Object.entries(sp)) {
    if (k === "collection") continue;
    if (Array.isArray(v)) { if (v.length) initialParams[k] = v.join(","); }
    else if (v) initialParams[k] = v;
  }
  const merged = { ...{ collection: slug }, ...initialParams };
  const query = parseProductQuery(new URLSearchParams(merged));

  const [result, facets, count, categories] = await Promise.all([
    cachedProducts({ ...query, limit: 24 }),
    getFacets(buildProductWhere({ collection: slug })),
    prisma.collectionProduct.count({ where: { collectionId: collection.id } }),
    prisma.category.findMany({ where: { isActive: true, parentId: null }, orderBy: { sortOrder: "asc" }, take: 12, select: { name: true, slug: true } }),
  ]);

  return (
    <>
      <div className="relative flex h-56 items-center justify-center overflow-hidden bg-gradient-to-br from-primary/90 to-[#4A2C3A] md:h-80">
        {collection.image && <Image src={collection.image} alt={collection.name} fill priority className="object-cover opacity-60" sizes="100vw" />}
        <div className="absolute inset-0 bg-black/25" />
        <div className="relative text-center">
          <p className="text-[11px] uppercase tracking-[0.3em] text-white/80">ROSÉVA Collection</p>
          <h1 className="mt-2 font-heading text-[clamp(1.8rem,5vw,3.2rem)] font-medium text-white">{collection.name}</h1>
          <p className="mt-1 text-xs text-white/85 md:text-sm">{count} {count === 1 ? "piece" : "pieces"}</p>
        </div>
      </div>

      <ProductBrowser
        breadcrumbs={[{ label: "Shop", href: "/shop" }, { label: collection.name }]}
        baseQuery={{ collection: slug }} initialParams={initialParams}
        facets={facets} categories={categories} showCategoryFilter
        initial={{ products: result.products.map((p) => toCardData(p)), total: result.total, page: result.page, pages: result.pages, limit: result.limit }}
      />

      {collection.description && (
        <section className="border-t border-black/5 bg-white">
          <div className="container-x max-w-3xl py-10">
            <p className="text-sm leading-relaxed text-ink-soft">{collection.description}</p>
          </div>
        </section>
      )}
    </>
  );
}
