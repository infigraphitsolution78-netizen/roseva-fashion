"use client";

import { useEffect, useState } from "react";
import type { ProductCardData } from "@/lib/storefront-types";
import { ProductCard } from "./product-card";
import { ProductCarousel } from "@/components/sections/client-bits";

const KEY = "roseva_recently_viewed";

export function RecentlyViewed({ current }: { current: ProductCardData }) {
  const [items, setItems] = useState<ProductCardData[]>([]);
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const raw = localStorage.getItem(KEY);
        const list: ProductCardData[] = raw ? JSON.parse(raw) : [];
        const next = [current, ...list.filter((p) => p.slug !== current.slug)].slice(0, 9);
        localStorage.setItem(KEY, JSON.stringify(next));
        setItems(next.filter((p) => p.slug !== current.slug).slice(0, 8));
      } catch { setItems([]); }
    }, 0);
    return () => clearTimeout(t);
  }, [current]);
  if (items.length === 0) return null;
  return (
    <section className="mt-16 border-t border-black/5 pt-10">
      <div className="container-x">
        <h2 className="font-heading text-2xl text-ink md:text-3xl">Recently Viewed</h2>
        <div className="mt-6">
          <ProductCarousel>
            {items.map((p) => (
              <div key={p.id} className="w-[42vw] max-w-[190px] shrink-0 snap-start sm:w-52"><ProductCard product={p} /></div>
            ))}
          </ProductCarousel>
        </div>
      </div>
    </section>
  );
}
