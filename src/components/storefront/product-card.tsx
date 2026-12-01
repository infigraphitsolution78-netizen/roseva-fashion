"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Heart, ShoppingBag, Eye, Star } from "lucide-react";
import { cn, discountPercent, formatINR } from "@/lib/utils";
import { useCart } from "@/components/cart-provider";
import { useWishlist } from "@/components/wishlist-provider";
import type { ProductCardData } from "@/lib/storefront-types";
import { QuickView } from "./quick-view";

const badgeStyles: Record<string, string> = {
  new: "bg-primary text-white",
  bestseller: "bg-accent text-ink",
  trending: "bg-secondary text-ink",
  sale: "bg-red-700 text-white",
};
const badgeLabels: Record<string, string> = {
  new: "New",
  bestseller: "Best Seller",
  trending: "Trending",
  sale: "Sale",
};

export function ProductCard({ product, priority = false }: { product: ProductCardData; priority?: boolean }) {
  const [quickView, setQuickView] = useState(false);
  const [imgIdx, setImgIdx] = useState(0);
  const { addItem } = useCart();
  const { has, toggle } = useWishlist();
  const wished = has(product.id);
  const off = discountPercent(product.price, product.mrp);

  const handleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggle({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      image: product.image ?? "",
      price: product.price,
      mrp: product.mrp,
    });
  };

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (product.outOfStock) return;
    if (product.sizes.length > 0) {
      setQuickView(true);
      return;
    }
    addItem({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      image: product.image ?? "",
      price: product.price,
      mrp: product.mrp,
      quantity: 1,
      stock: 99,
    });
  };

  return (
    <>
      <div
        className="group relative"
        onMouseEnter={() => product.image2 && setImgIdx(1)}
        onMouseLeave={() => setImgIdx(0)}
      >
        <Link href={`/product/${product.slug}`} className="block">
          <div className="card-zoom relative aspect-[3/4] overflow-hidden rounded-[var(--radius-card)] bg-surface">
            {product.image ? (
              <Image
                src={product.image}
                alt={product.name}
                fill
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                className="object-cover"
                priority={priority}
              />
            ) : (
              <div className="flex h-full items-center justify-center bg-gradient-to-br from-secondary/40 to-accent/30 font-heading text-primary">
                ROSÉVA
              </div>
            )}
            {imgIdx === 1 && product.image2 && (
              <Image
                src={product.image2}
                alt=""
                fill
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                className="object-cover"
              />
            )}

            {/* Badges */}
            <div className="absolute left-2 top-2 flex flex-col gap-1">
              {product.badge && (
                <span className={cn("rounded-sm px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider", badgeStyles[product.badge])}>
                  {badgeLabels[product.badge]}
                </span>
              )}
              {off > 0 && (
                <span className="rounded-sm bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-primary">
                  {off}% OFF
                </span>
              )}
            </div>

            {product.outOfStock && (
              <div className="absolute inset-0 flex items-center justify-center bg-white/60">
                <span className="bg-ink px-3 py-1 text-[11px] font-medium uppercase tracking-widest text-white">
                  Out of Stock
                </span>
              </div>
            )}

            {/* Hover actions */}
            {!product.outOfStock && (
              <div className="absolute inset-x-2 bottom-2 hidden translate-y-2 gap-2 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 md:flex">
                <button
                  onClick={handleQuickAdd}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-[var(--radius-btn)] bg-white/95 py-2 text-[11px] font-semibold uppercase tracking-wider text-ink shadow-md backdrop-blur transition hover:bg-primary hover:text-white"
                >
                  <ShoppingBag size={13} /> Add to Bag
                </button>
                <button
                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); setQuickView(true); }}
                  className="flex items-center justify-center rounded-[var(--radius-btn)] bg-white/95 px-3 text-ink shadow-md backdrop-blur transition hover:bg-primary hover:text-white"
                  aria-label="Quick view"
                >
                  <Eye size={14} />
                </button>
              </div>
            )}
          </div>
        </Link>

        {/* Wishlist */}
        <button
          onClick={handleWishlist}
          aria-label={wished ? "Remove from wishlist" : "Add to wishlist"}
          className={cn(
            "absolute right-2 top-2 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 shadow-sm backdrop-blur transition hover:scale-110",
            wished ? "text-primary" : "text-ink/60 hover:text-primary"
          )}
        >
          <Heart size={15} fill={wished ? "currentColor" : "none"} />
        </button>

        {/* Info */}
        <div className="mt-2 px-0.5">
          <Link href={`/product/${product.slug}`}>
            <h3 className="clamp-1 text-[13px] font-medium leading-snug text-ink transition-colors hover:text-primary md:text-sm">
              {product.name}
            </h3>
          </Link>
          {product.ratingCount > 0 && (
            <div className="mt-0.5 flex items-center gap-1 text-[11px] text-ink-soft">
              <Star size={11} className="fill-accent text-accent" />
              <span>{product.ratingAvg.toFixed(1)}</span>
              <span className="text-ink-soft/70">({product.ratingCount})</span>
            </div>
          )}
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-sm font-semibold text-ink">{formatINR(product.price)}</span>
            {product.mrp > product.price && (
              <span className="text-xs text-ink-soft line-through">{formatINR(product.mrp)}</span>
            )}
          </div>
          {product.colors.length > 0 && (
            <div className="mt-1 flex gap-1">
              {product.colors.slice(0, 5).map((c) => (
                <span
                  key={c.name}
                  title={c.name}
                  className="h-3 w-3 rounded-full border border-black/10"
                  style={{ backgroundColor: c.hex ?? "#ccc" }}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {quickView && <QuickView product={product} onClose={() => setQuickView(false)} />}
    </>
  );
}
