"use client";

import Link from "next/link";
import { Heart, X } from "lucide-react";
import { useCart } from "@/components/cart-provider";
import { useWishlist } from "@/components/wishlist-provider";
import type { ProductCardData } from "@/lib/storefront-types";
import { ProductCard } from "./product-card";

export function WishlistPage() {
  const { items, remove, hydrated, clear } = useWishlist();
  const { addItem, openCart } = useCart();

  const cards: ProductCardData[] = items.map((i) => ({
    id: i.productId, name: i.name, slug: i.slug, price: i.price, mrp: i.mrp,
    image: i.image || null, image2: null, badge: null, outOfStock: false,
    colors: [], sizes: [], ratingAvg: 0, ratingCount: 0,
  }));

  const addAll = () => {
    items.forEach((i) => addItem({ productId: i.productId, slug: i.slug, name: i.name, image: i.image, price: i.price, mrp: i.mrp, quantity: 1, stock: 99 }));
    clear();
    openCart();
  };

  if (!hydrated) return <div className="container-x py-10"><div className="skeleton h-8 w-48 rounded" /><div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton aspect-[3/4] rounded-[var(--radius-card)]" />)}</div></div>;

  if (items.length === 0) {
    return (
      <div className="container-x flex flex-col items-center justify-center py-24 text-center">
        <Heart size={52} className="text-ink-soft/40" />
        <h1 className="mt-5 font-heading text-2xl text-ink md:text-3xl">Your wishlist is empty</h1>
        <p className="mt-2 text-sm text-ink-soft">Save pieces you love for later.</p>
        <Link href="/shop" className="mt-7 rounded-[var(--radius-btn)] bg-primary px-10 py-3.5 text-xs font-semibold uppercase tracking-widest text-white hover:opacity-90">Explore Shop</Link>
      </div>
    );
  }

  return (
    <div className="container-x py-6 md:py-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-[clamp(1.4rem,3.5vw,2.2rem)] font-medium text-ink">My Wishlist</h1>
          <p className="mt-1 text-sm text-ink-soft">{items.length} {items.length === 1 ? "piece" : "pieces"} saved</p>
        </div>
        <button onClick={addAll} className="rounded-[var(--radius-btn)] bg-primary px-6 py-3 text-xs font-semibold uppercase tracking-widest text-white hover:opacity-90">
          Add All to Bag
        </button>
      </div>
      <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-3 xl:grid-cols-4 md:gap-x-5 md:gap-y-8">
        {cards.map((p, i) => (
          <div key={p.id} className="relative">
            <ProductCard product={p} />
            <button onClick={() => remove(items[i].productId)} aria-label="Remove from wishlist"
              className="absolute right-1 top-1 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-ink-soft shadow-sm backdrop-blur transition hover:text-red-600">
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
