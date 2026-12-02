import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getFacets, buildProductWhere } from "@/lib/catalog";
import { cachedProducts } from "@/lib/cached";
import { parseProductQuery } from "@/lib/api-utils";
import { toCardData } from "@/lib/storefront-types";
import { ProductBrowser } from "@/components/storefront/product-browser";

export const dynamic = "force-dynamic";

async function getCategory(slug: string) {
  return prisma.category.findFirst({
    where: { slug, isActive: true },
    include: { parent: true, children: { where: { isActive: true }, orderBy: { sortOrder: "asc" } } },
  });
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = await getCategory(slug);
  if (!c) return {};
  return { title: c.seoTitle ?? c.name, description: c.seoDescription ?? c.description?.slice(0, 160) };
}

export default async function CategoryPage({ params, searchParams }: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const category = await getCategory(slug);
  if (!category) notFound();
  const isSub = !!category.parentId;
  const preset: Record<string, string> = isSub ? { subcategory: slug } : { category: slug };

  const initialParams: Record<string, string> = {};
  for (const [k, v] of Object.entries(sp)) {
    if (["category", "subcategory", "collection", "q"].includes(k)) continue;
    if (Array.isArray(v)) { if (v.length) initialParams[k] = v.join(","); }
    else if (v) initialParams[k] = v;
  }
  const merged = { ...preset, ...initialParams };
  const query = parseProductQuery(new URLSearchParams(merged));

  const [result, facets, count, siblings] = await Promise.all([
    cachedProducts({ ...query, limit: 24 }),
    getFacets(buildProductWhere(query)),
    prisma.product.count({ where: buildProductWhere(isSub ? { subcategory: slug } : { category: slug }) }),
    category.parentId
      ? prisma.category.findMany({ where: { parentId: category.parentId, isActive: true }, orderBy: { sortOrder: "asc" }, select: { name: true, slug: true } })
      : prisma.category.findMany({ where: { isActive: true, parentId: null }, orderBy: { sortOrder: "asc" }, select: { name: true, slug: true }, take: 12 }),
  ]);

  const banner = category.bannerImage ?? category.image ?? category.mobileImage;

  return (
    <>
      <div className="relative h-56 overflow-hidden bg-secondary/40 md:h-80">
        {banner ? (
          <>
            <Image src={banner} alt={category.name} fill priority className="object-cover" sizes="100vw" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/20 to-transparent" />
          </>
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-secondary/60 via-bg to-accent/40" />
        )}
        <div className="absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
          <p className="text-[11px] uppercase tracking-[0.3em] text-white/80 drop-shadow">ROSÉVA</p>
          <h1 className="mt-2 font-heading text-[clamp(1.8rem,5vw,3.2rem)] font-medium text-white drop-shadow">{category.name}</h1>
          <p className="mt-1 text-xs text-white/85 md:text-sm">{count} {count === 1 ? "piece" : "pieces"}</p>
        </div>
      </div>

      <ProductBrowser
        breadcrumbs={[
          { label: "Shop", href: "/shop" },
          ...(category.parent ? [{ label: category.parent.name, href: `/category/${category.parent.slug}` }] : []),
          { label: category.name },
        ]}
        baseQuery={preset} initialParams={initialParams}
        facets={facets} categories={siblings.filter((s) => s.slug !== slug)}
        initial={{ products: result.products.map((p) => toCardData(p)), total: result.total, page: result.page, pages: result.pages, limit: result.limit }}
      />

      {(category.description || category.children.length > 0 || siblings.length > 0) && (
        <section className="border-t border-black/5 bg-white">
          <div className="container-x max-w-3xl py-10">
            {category.description && <p className="text-sm leading-relaxed text-ink-soft">{category.description}</p>}
            {(category.children.length > 0 || siblings.filter((s) => s.slug !== slug).length > 0) && (
              <div className="mt-6">
                <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-ink">Explore more</h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {[...category.children, ...siblings.filter((s) => s.slug !== slug && !category.children.some((c) => c.slug === s.slug))].slice(0, 10).map((c) => (
                    <Link key={c.slug} href={`/category/${c.slug}`} className="rounded-full border border-black/10 px-4 py-1.5 text-xs text-ink transition hover:border-primary hover:text-primary">{c.name}</Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}
    </>
  );
}
