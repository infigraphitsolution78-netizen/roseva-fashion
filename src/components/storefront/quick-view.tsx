"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { X, Heart, Minus, Plus, ShoppingBag, Star, Ruler } from "lucide-react";
import { cn, discountPercent, formatINR } from "@/lib/utils";
import { useCart } from "@/components/cart-provider";
import { useWishlist } from "@/components/wishlist-provider";
import type { ProductCardData } from "@/lib/storefront-types";

interface Variant {
  id: string; size: string | null; color: string | null; stock: number;
  price: number | null; sku: string | null; imageUrl: string | null; isActive: boolean;
}
interface FullProduct {
  id: string; name: string; slug: string; price: number; mrp: number;
  shortDescription: string | null; fabric: string | null; fit: string | null;
  images: { id: string; url: string; alt: string | null; colorName: string | null }[];
  variants: Variant[];
  colors: { name: string; hex?: string }[] | null;
  ratingAvg: number; ratingCount: number; stock: number;
  category: { name: string; slug: string } | null;
}

export function QuickView({ product, onClose }: { product: ProductCardData; onClose: () => void }) {
  const [detail, setDetail] = useState<FullProduct | null>(null);
  const [size, setSize] = useState<string | null>(null);
  const [color, setColor] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [imgIdx, setImgIdx] = useState(0);
  const { addItem } = useCart();
  const { has, toggle } = useWishlist();

  useEffect(() => {
    fetch(`/api/products/${product.slug}`)
      .then((r) => r.json())
      .then((d) => setDetail(d.data?.product ?? null))
      .catch(() => {});
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [product.slug, onClose]);

  const variants = detail?.variants ?? [];
  const sizes = [...new Set(variants.map((v) => v.size).filter(Boolean))] as string[];
  const colors = detail?.colors?.length
    ? detail.colors
    : [...new Map(variants.filter((v) => v.color).map((v) => [v.color!, { name: v.color! }])).values()];

  const selectedVariant = variants.find(
    (v) =>
      v.isActive &&
      (sizes.length === 0 || v.size === size) &&
      (colors.length === 0 || (v.color ?? "") === (color ?? v.color))
  ) ?? variants.find((v) => v.isActive && (sizes.length === 0 || v.size === size));

  const stock = selectedVariant ? selectedVariant.stock : detail?.stock ?? 99;
  const outOfStock = stock <= 0;
  const unitPrice = selectedVariant?.price ?? detail?.price ?? product.price;
  const mrp = detail?.mrp ?? product.mrp;
  const off = discountPercent(unitPrice, mrp);
  const image = detail?.images[imgIdx]?.url ?? product.image;

  const addToBag = () => {
    if (outOfStock) return;
    if (sizes.length > 0 && !size) return;
    addItem({
      productId: product.id,
      variantId: selectedVariant?.id ?? null,
      slug: product.slug,
      name: product.name,
      image: image ?? "",
      price: unitPrice,
      mrp,
      size: selectedVariant?.size ?? size,
      color: selectedVariant?.color ?? color,
      quantity: qty,
      stock,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl md:flex-row">
        <button
          onClick={onClose}
          className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-ink shadow"
          aria-label="Close"
        >
          <X size={18} />
        </button>

        {/* Image */}
        <div className="relative aspect-[3/4] w-full shrink-0 bg-bg md:w-1/2">
          {image ? (
            <Image src={image} alt={product.name} fill className="object-cover" sizes="(max-width:768px) 100vw, 50vw" />
          ) : (
            <div className="flex h-full items-center justify-center font-heading text-primary">ROSÉVA</div>
          )}
          {detail && detail.images.length > 1 && (
            <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
              {detail.images.slice(0, 5).map((im, i) => (
                <button
                  key={im.id}
                  onClick={() => setImgIdx(i)}
                  className={cn("h-1.5 rounded-full transition-all", i === imgIdx ? "w-5 bg-primary" : "w-1.5 bg-white/70")}
                  aria-label={`Image ${i + 1}`}
                />
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-5 md:p-6">
          {detail?.category && (
            <Link href={`/category/${detail.category.slug}`} className="text-[11px] uppercase tracking-[0.2em] text-ink-soft hover:text-primary">
              {detail.category.name}
            </Link>
          )}
          <h2 className="mt-1 font-heading text-xl leading-tight text-ink md:text-2xl">{product.name}</h2>
          {detail && detail.ratingCount > 0 && (
            <div className="mt-1 flex items-center gap-1 text-xs text-ink-soft">
              <Star size={12} className="fill-accent text-accent" />
              {detail.ratingAvg.toFixed(1)} · {detail.ratingCount} reviews
            </div>
          )}
          {detail?.shortDescription && (
            <p className="mt-2 line-clamp-3 text-sm text-ink-soft">{detail.shortDescription}</p>
          )}

          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-lg font-semibold text-ink">{formatINR(unitPrice)}</span>
            {mrp > unitPrice && <span className="text-sm text-ink-soft line-through">{formatINR(mrp)}</span>}
            {off > 0 && <span className="text-xs font-medium text-primary">({off}% off)</span>}
          </div>

          {/* Color */}
          {colors.length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-medium uppercase tracking-wider text-ink-soft">
                Colour{color ? `: ${color}` : ""}
              </p>
              <div className="mt-2 flex gap-2">
                {colors.map((c) => {
                  const hex = (c as { hex?: string }).hex;
                  const active = color === c.name || (!color && colors.length === 1);
                  return (
                    <button
                      key={c.name}
                      onClick={() => setColor(c.name)}
                      title={c.name}
                      className={cn(
                        "flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs transition",
                        active ? "border-primary bg-primary/5 text-primary" : "border-black/10 text-ink hover:border-primary/50"
                      )}
                    >
                      {hex && <span className="h-4 w-4 rounded-full border border-black/10" style={{ backgroundColor: hex }} />}
                      {c.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Size */}
          {sizes.length > 0 && (
            <div className="mt-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-wider text-ink-soft">Size{size ? `: ${size}` : ""}</p>
                <Link href="/size-guide" className="flex items-center gap-1 text-[11px] text-primary hover:underline">
                  <Ruler size={11} /> Size Guide
                </Link>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {sizes.map((s) => {
                  const v = variants.find((x) => x.size === s && x.isActive);
                  const sOut = v ? v.stock <= 0 : false;
                  return (
                    <button
                      key={s}
                      disabled={sOut}
                      onClick={() => setSize(s)}
                      className={cn(
                        "min-w-11 rounded-[var(--radius-btn)] border px-3 py-2 text-xs font-medium transition",
                        size === s
                          ? "border-primary bg-primary text-white"
                          : sOut
                            ? "cursor-not-allowed border-black/10 text-ink-soft/50 line-through"
                            : "border-black/15 text-ink hover:border-primary"
                      )}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
              {size && selectedVariant && (
                <p className={cn("mt-1.5 text-xs", outOfStock ? "text-red-600" : "text-green-700")}>
                  {outOfStock ? "Out of stock" : `${stock} in stock`}
                </p>
              )}
            </div>
          )}

          {/* Qty + actions */}
          <div className="mt-5 flex items-center gap-3">
            <div className="flex items-center rounded-[var(--radius-btn)] border border-black/15">
              <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="flex h-10 w-9 items-center justify-center" aria-label="Decrease"><Minus size={14} /></button>
              <span className="w-8 text-center text-sm">{qty}</span>
              <button onClick={() => setQty((q) => Math.min(stock || 10, q + 1))} className="flex h-10 w-9 items-center justify-center" aria-label="Increase"><Plus size={14} /></button>
            </div>
            <button
              onClick={addToBag}
              disabled={outOfStock || (sizes.length > 0 && !size)}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-[var(--radius-btn)] bg-primary text-sm font-semibold uppercase tracking-wider text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ShoppingBag size={15} /> {outOfStock ? "Out of Stock" : sizes.length > 0 && !size ? "Select Size" : "Add to Bag"}
            </button>
            <button
              onClick={() => toggle({ productId: product.id, slug: product.slug, name: product.name, image: image ?? "", price: unitPrice, mrp })}
              className={cn("flex h-11 w-11 items-center justify-center rounded-[var(--radius-btn)] border transition", has(product.id) ? "border-primary text-primary" : "border-black/15 text-ink hover:border-primary")}
              aria-label="Wishlist"
            >
              <Heart size={16} fill={has(product.id) ? "currentColor" : "none"} />
            </button>
          </div>

          <Link href={`/product/${product.slug}`} onClick={onClose} className="mt-4 text-center text-xs font-medium uppercase tracking-widest text-primary hover:underline">
            View Full Details
          </Link>
        </div>
      </div>
    </div>
  );
}
