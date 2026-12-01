import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Star } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getProductBySlug, getRelatedProducts, productCardInclude } from "@/lib/catalog";
import { toCardData } from "@/lib/storefront-types";
import { loadShipping, loadPayment } from "@/lib/settings";
import { PdpClient, type PdpProduct } from "@/components/storefront/pdp-client";
import { RecentlyViewed } from "@/components/storefront/recently-viewed";
import { ProductCard } from "@/components/storefront/product-card";
import { ReviewForm } from "@/components/sections/client-bits";

export const dynamic = "force-dynamic";

type FullProduct = NonNullable<Awaited<ReturnType<typeof getProductBySlug>>>;

function toPdp(p: FullProduct): PdpProduct {
  return {
    id: p.id, name: p.name, slug: p.slug, sku: p.sku, brand: p.brand,
    price: p.price, mrp: p.mrp, stock: p.stock,
    shortDescription: p.shortDescription, description: p.description,
    fabric: p.fabric, material: p.material, pattern: p.pattern, fit: p.fit,
    neckType: p.neckType, sleeveType: p.sleeveType, occasion: p.occasion,
    washCare: p.washCare, modelDetails: p.modelDetails, weight: p.weight, dimensions: p.dimensions,
    colors: (p.colors as { name: string; hex?: string }[] | null) ?? null,
    images: p.images.map((i) => ({ id: i.id, url: i.url, alt: i.alt, colorName: i.colorName })),
    variants: p.variants.map((v) => ({ id: v.id, size: v.size, color: v.color, stock: v.stock, price: v.price, sku: v.sku, imageUrl: v.imageUrl, isActive: v.isActive })),
    ratingAvg: p.ratingAvg, ratingCount: p.ratingCount, soldCount: p.soldCount,
    category: p.category ? { name: p.category.name, slug: p.category.slug } : null,
    subcategory: p.subcategory ? { name: p.subcategory.name, slug: p.subcategory.slug } : null,
  };
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProductBySlug(slug);
  if (!p) return {};
  const image = p.images[0]?.url;
  return {
    title: p.seoTitle ?? p.name,
    description: p.seoDescription ?? p.shortDescription ?? undefined,
    openGraph: { images: image ? [image] : undefined },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const [related, completeLook, shipping, payment] = await Promise.all([
    getRelatedProducts(product.id, product.categoryId, 8),
    prisma.product.findMany({
      where: { status: "published", id: { not: product.id }, isTrending: true },
      orderBy: { soldCount: "desc" }, take: 8, include: productCardInclude,
    }),
    loadShipping(), loadPayment(),
  ]);

  const pdp = toPdp(product);
  const relatedCards = related.map((p) => toCardData(p));
  const completeCards = completeLook.map((p) => toCardData(p));
  const currentCard = toCardData(product);
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://roseva.in";

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Product", name: product.name, sku: product.sku ?? undefined,
        brand: { "@type": "Brand", name: product.brand ?? "ROSÉVA" },
        description: product.shortDescription ?? product.description ?? undefined,
        image: product.images.map((i) => i.url),
        offers: {
          "@type": "Offer", url: `${baseUrl}/product/${product.slug}`,
          priceCurrency: "INR", price: product.price,
          availability: product.stock > 0 || product.variants.some((v) => v.stock > 0) ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        },
        ...(product.ratingCount > 0 ? { aggregateRating: { "@type": "AggregateRating", ratingValue: product.ratingAvg, reviewCount: product.ratingCount } } : {}),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: baseUrl },
          ...(product.category ? [{ "@type": "ListItem", position: 2, name: product.category.name, item: `${baseUrl}/category/${product.category.slug}` }] : []),
          { "@type": "ListItem", position: product.category ? 3 : 2, name: product.name, item: `${baseUrl}/product/${product.slug}` },
        ],
      },
    ],
  };

  const dist = [5, 4, 3, 2, 1].map((r) => ({ r, n: product.reviews.filter((rv) => rv.rating === r).length }));

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="border-b border-black/5 bg-white">
        <div className="container-x flex flex-wrap items-center gap-1.5 py-3 text-[11px] uppercase tracking-wider text-ink-soft">
          <Link href="/" className="hover:text-primary">Home</Link>
          <span>/</span>
          <Link href="/shop" className="hover:text-primary">Shop</Link>
          {product.category && (<><span>/</span><Link href={`/category/${product.category.slug}`} className="hover:text-primary">{product.category.name}</Link></>)}
          <span>/</span><span className="text-ink">{product.name}</span>
        </div>
      </div>

      <PdpClient product={pdp} shipping={shipping} payment={payment} />

      <section className="border-t border-black/5 bg-white">
        <div className="container-x grid gap-10 py-12 md:grid-cols-[280px_1fr]">
          <div>
            <h2 className="font-heading text-2xl text-ink">Ratings & Reviews</h2>
            <div className="mt-4 flex items-end gap-3">
              <span className="font-heading text-5xl text-ink">{product.ratingAvg.toFixed(1)}</span>
              <div>
                <div className="flex gap-0.5">{[1, 2, 3, 4, 5].map((i) => <Star key={i} className={`h-4 w-4 ${i <= Math.round(product.ratingAvg) ? "fill-accent text-accent" : "text-black/15"}`} />)}</div>
                <p className="mt-1 text-xs text-ink-soft">{product.ratingCount} reviews</p>
              </div>
            </div>
            <div className="mt-4 space-y-1.5">
              {dist.map(({ r, n }) => (
                <div key={r} className="flex items-center gap-2 text-xs text-ink-soft">
                  <span className="w-3">{r}</span><Star size={10} className="fill-accent text-accent" />
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/5"><div className="h-full bg-accent" style={{ width: `${product.ratingCount ? (n / product.ratingCount) * 100 : 0}%` }} /></div>
                  <span className="w-6 text-right">{n}</span>
                </div>
              ))}
            </div>
          </div>
          <div>
            {product.reviews.length === 0 ? (
              <p className="text-sm text-ink-soft">No reviews yet — be the first to share your experience.</p>
            ) : (
              <ul className="space-y-5">
                {product.reviews.map((r) => (
                  <li key={r.id} className="border-b border-black/5 pb-5 last:border-0">
                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary/60 font-heading text-xs text-primary">{r.customerName.slice(0, 1)}</span>
                      <div>
                        <p className="text-sm font-medium text-ink">{r.customerName}{r.isVerifiedPurchase && <span className="ml-2 rounded-full bg-green-50 px-2 py-0.5 text-[10px] font-medium text-green-700">Verified</span>}</p>
                        <div className="flex gap-0.5">{[1, 2, 3, 4, 5].map((i) => <Star key={i} className={`h-3 w-3 ${i <= r.rating ? "fill-accent text-accent" : "text-black/15"}`} />)}</div>
                      </div>
                      <span className="ml-auto text-[11px] text-ink-soft">{new Date(r.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>
                    </div>
                    {r.title && <p className="mt-2 text-sm font-medium text-ink">{r.title}</p>}
                    <p className="mt-1 text-sm leading-relaxed text-ink-soft">{r.comment}</p>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-8 max-w-xl">
              <h3 className="text-sm font-semibold text-ink">Write a Review</h3>
              <div className="mt-3"><ReviewForm productId={product.id} /></div>
            </div>
          </div>
        </div>
      </section>

      {relatedCards.length > 0 && (
        <section className="container-x py-12">
          <h2 className="font-heading text-2xl text-ink md:text-3xl">You May Also Like</h2>
          <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-4 md:gap-x-5 md:gap-y-8">
            {relatedCards.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}

      {completeCards.length > 0 && (
        <section className="border-t border-black/5 bg-white">
          <div className="container-x py-12">
            <h2 className="font-heading text-2xl text-ink md:text-3xl">Complete the Look</h2>
            <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-4 md:gap-x-5 md:gap-y-8">
              {completeCards.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          </div>
        </section>
      )}

      <RecentlyViewed current={currentCard} />
    </>
  );
}
