"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Heart, Minus, Plus, ShoppingBag, Star, ChevronLeft, ChevronRight, X, Truck, RotateCcw, Ruler, ShieldCheck, ChevronDown } from "lucide-react";
import { cn, discountPercent, formatINR } from "@/lib/utils";
import { useCart } from "@/components/cart-provider";
import { useWishlist } from "@/components/wishlist-provider";

export interface PdpVariant {
  id: string; size: string | null; color: string | null; stock: number;
  price: number | null; sku: string | null; imageUrl: string | null; isActive: boolean;
}
export interface PdpImage { id: string; url: string; alt: string | null; colorName: string | null }
export interface PdpProduct {
  id: string; name: string; slug: string; sku: string | null; brand: string | null;
  price: number; mrp: number; stock: number;
  shortDescription: string | null; description: string | null;
  fabric: string | null; material: string | null; pattern: string | null; fit: string | null;
  neckType: string | null; sleeveType: string | null; occasion: string | null;
  washCare: string | null; modelDetails: string | null; weight: number | null; dimensions: string | null;
  colors: { name: string; hex?: string }[] | null;
  images: PdpImage[]; variants: PdpVariant[];
  ratingAvg: number; ratingCount: number; soldCount: number;
  category: { name: string; slug: string } | null;
  subcategory: { name: string; slug: string } | null;
}
export interface ShippingInfo {
  charge: number; freeAbove: number; codCharge: number; estimatedDelivery: string;
  returnDays: number; returnEligible: boolean; codEnabled?: boolean;
}
export interface PaymentInfo { codEnabled: boolean; onlineEnabled: boolean; onlineProvider?: string }

export function PdpClient({ product, shipping, payment }: { product: PdpProduct; shipping: ShippingInfo; payment: PaymentInfo }) {
  const [imgIdx, setImgIdx] = useState(0);
  const [color, setColor] = useState<string | null>(null);
  const [prevColor, setPrevColor] = useState<string | null>(null);
  if (prevColor !== color) { setPrevColor(color); setImgIdx(0); }
  const [size, setSize] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [lightbox, setLightbox] = useState(false);
  const [zoom, setZoom] = useState({ x: 50, y: 50, on: false });
  const touchX = useRef<number | null>(null);
  const { addItem, openCart } = useCart();
  const { has, toggle } = useWishlist();
  const router = useRouter();
  const wished = has(product.id);

  const activeVariants = useMemo(() => product.variants.filter((v) => v.isActive), [product.variants]);
  const hasVariants = activeVariants.length > 0;

  const sizes = useMemo(() => {
    const seen = new Map<string, string>();
    activeVariants.forEach((v) => { if (v.size && !seen.has(v.size.toLowerCase())) seen.set(v.size.toLowerCase(), v.size); });
    return [...seen.values()].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  }, [activeVariants]);

  const colorOptions = useMemo(() => {
    if (product.colors?.length) return product.colors.map((c) => c.name);
    const seen = new Map<string, string>();
    activeVariants.forEach((v) => { if (v.color && !seen.has(v.color.toLowerCase())) seen.set(v.color.toLowerCase(), v.color); });
    return [...seen.values()];
  }, [product.colors, activeVariants]);

  const matching = useMemo(() => activeVariants.filter((v) =>
    (!size || v.size === size) && (!color || (v.color ?? "").toLowerCase() === color.toLowerCase())
  ), [activeVariants, size, color]);

  const inStock = hasVariants ? matching.some((v) => v.stock > 0) || (!size && !color && activeVariants.some((v) => v.stock > 0)) : product.stock > 0;
  const availableStock = hasVariants ? matching.reduce((s, v) => s + v.stock, 0) || activeVariants.reduce((s, v) => s + v.stock, 0) : product.stock;
  const exactVariant = matching.find((v) => v.stock > 0) ?? matching[0] ?? null;
  const unitPrice = exactVariant?.price ?? product.price;
  const mrp = product.mrp;
  const off = discountPercent(unitPrice, mrp);

  const needSize = sizes.length > 0;
  const needColor = colorOptions.length > 0;
  const canAdd = inStock && (!needSize || !!size) && (!needColor || !!color);

  const galleryImages = useMemo(() => {
    if (!color) return product.images;
    const filtered = product.images.filter((im) => im.colorName && im.colorName.toLowerCase() === color.toLowerCase());
    return filtered.length ? filtered : product.images;
  }, [product.images, color]);

  useEffect(() => {
    if (!lightbox) return;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightbox(false);
      if (e.key === "ArrowRight") setImgIdx((i) => (i + 1) % galleryImages.length);
      if (e.key === "ArrowLeft") setImgIdx((i) => (i - 1 + galleryImages.length) % galleryImages.length);
    };
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = ""; window.removeEventListener("keydown", onKey); };
  }, [lightbox, galleryImages.length]);

  const currentImage = galleryImages[Math.min(imgIdx, galleryImages.length - 1)] ?? product.images[0];
  const imageUrl = currentImage?.url ?? null;

  const buildItem = () => ({
    productId: product.id,
    variantId: exactVariant?.id ?? null,
    slug: product.slug,
    name: product.name,
    image: imageUrl ?? "",
    price: unitPrice,
    mrp,
    size: exactVariant?.size ?? size,
    color: exactVariant?.color ?? color,
    quantity: qty,
    stock: Math.max(availableStock, 1),
  });

  const addToBag = () => { if (canAdd) { addItem(buildItem()); openCart(); } };
  const buyNow = () => { if (canAdd) { addItem(buildItem()); openCart(); router.push("/checkout"); } };

  const stars = (n: number) => (
    <span className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={cn("h-4 w-4", i <= Math.round(n) ? "fill-accent text-accent" : "text-black/15")} />
      ))}
    </span>
  );

  const detailRows: [string, ReactNode][] = ([
    ["Fabric", product.fabric], ["Material", product.material], ["Pattern", product.pattern],
    ["Fit", product.fit], ["Neckline", product.neckType], ["Sleeve", product.sleeveType],
    ["Occasion", product.occasion], ["Care", product.washCare], ["Model", product.modelDetails],
    ["Weight", product.weight ? `${product.weight} kg` : null],
    ["Dimensions", product.dimensions],
  ] as [string, ReactNode][]).filter(([, v]) => v);

  return (
    <div className="container-x py-5 md:py-10">
      <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
        {/* Gallery */}
        <div>
          <div
            className="card-zoom relative aspect-[3/4] cursor-zoom-in overflow-hidden rounded-[var(--radius-card)] bg-surface"
            onMouseMove={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100, on: true });
            }}
            onMouseLeave={() => setZoom((z) => ({ ...z, on: false }))}
            onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
            onTouchEnd={(e) => {
              if (touchX.current === null) return;
              const dx = e.changedTouches[0].clientX - touchX.current;
              if (Math.abs(dx) > 40 && galleryImages.length > 1)
                setImgIdx((i) => (dx < 0 ? (i + 1) % galleryImages.length : (i - 1 + galleryImages.length) % galleryImages.length));
              touchX.current = null;
            }}
            onClick={() => setLightbox(true)}
          >
            {imageUrl ? (
              <Image src={imageUrl} alt={currentImage?.alt ?? product.name} fill priority
                className={cn("object-cover transition-transform duration-300", zoom.on && "scale-[1.8]")}
                style={{ transformOrigin: `${zoom.x}% ${zoom.y}%` }} sizes="(max-width:1024px) 100vw, 50vw" />
            ) : (
              <div className="flex h-full items-center justify-center font-heading text-primary">ROSÉVA</div>
            )}
            {galleryImages.length > 1 && (
              <span className="absolute bottom-3 right-3 rounded-full bg-white/85 px-2.5 py-1 text-[10px] font-medium text-ink backdrop-blur">
                {Math.min(imgIdx, galleryImages.length - 1) + 1} / {galleryImages.length}
              </span>
            )}
          </div>
          {galleryImages.length > 1 && (
            <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
              {galleryImages.map((im, i) => (
                <button key={im.id} onClick={() => setImgIdx(i)}
                  className={cn("relative h-20 w-16 shrink-0 overflow-hidden rounded-lg border bg-surface transition", i === imgIdx ? "border-primary ring-1 ring-primary" : "border-black/10 hover:border-primary/50")}
                  aria-label={`View image ${i + 1}`}>
                  <Image src={im.url} alt={im.alt ?? ""} fill className="object-cover" sizes="64px" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div className="lg:sticky lg:top-32 lg:self-start">
          {product.category && (
            <div className="flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-ink-soft">
              <Link href={`/category/${product.category.slug}`} className="hover:text-primary">{product.category.name}</Link>
              {product.subcategory && (<><span>/</span><Link href={`/category/${product.subcategory.slug}`} className="hover:text-primary">{product.subcategory.name}</Link></>)}
            </div>
          )}
          <h1 className="mt-2 font-heading text-[clamp(1.5rem,4vw,2.4rem)] font-medium leading-tight text-ink">{product.name}</h1>
          {product.ratingCount > 0 && (
            <div className="mt-2 flex items-center gap-2 text-xs text-ink-soft">
              {stars(product.ratingAvg)}<span className="font-medium text-ink">{product.ratingAvg.toFixed(1)}</span>
              <span>· {product.ratingCount} reviews</span>
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-baseline gap-2.5">
            <span className="text-2xl font-semibold text-ink">{formatINR(unitPrice)}</span>
            {mrp > unitPrice && <span className="text-base text-ink-soft line-through">{formatINR(mrp)}</span>}
            {off > 0 && <span className="rounded-sm bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">{off}% off</span>}
          </div>
          <p className="mt-1 text-[11px] text-ink-soft">Inclusive of all taxes · Free shipping over {formatINR(shipping.freeAbove)}</p>

          {product.shortDescription && <p className="mt-4 text-sm leading-relaxed text-ink-soft">{product.shortDescription}</p>}

          {colorOptions.length > 0 && (
            <div className="mt-6">
              <p className="text-xs font-medium uppercase tracking-wider text-ink-soft">Colour{color ? `: ${color}` : ""}</p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {colorOptions.map((c) => {
                  const hex = product.colors?.find((x) => x.name === c)?.hex;
                  const active = color === c;
                  return (
                    <button key={c} onClick={() => setColor(color === c ? null : c)} title={c}
                      className={cn("flex h-10 items-center gap-1.5 rounded-full border px-3.5 text-xs transition", active ? "border-primary bg-primary/5 text-primary" : "border-black/15 text-ink hover:border-primary/60")}>
                      <span className="h-4 w-4 rounded-full border border-black/10" style={{ backgroundColor: hex ?? "#d8c4cc" }} />{c}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {sizes.length > 0 && (
            <div className="mt-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-wider text-ink-soft">Size{size ? `: ${size}` : ""}</p>
                <Link href="/size-guide" className="flex items-center gap-1 text-[11px] text-primary hover:underline"><Ruler size={11} /> Size Guide</Link>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {sizes.map((s) => {
                  const vs = activeVariants.filter((v) => v.size === s && (!color || (v.color ?? "").toLowerCase() === color.toLowerCase()));
                  const sOut = vs.length > 0 && vs.every((v) => v.stock <= 0);
                  return (
                    <button key={s} disabled={sOut} onClick={() => setSize(size === s ? null : s)}
                      className={cn("min-w-11 rounded-[var(--radius-btn)] border px-3.5 py-2.5 text-xs font-medium transition",
                        size === s ? "border-primary bg-primary text-white" : sOut ? "cursor-not-allowed border-black/10 text-ink-soft/50 line-through" : "border-black/15 text-ink hover:border-primary")}>
                      {s}
                    </button>
                  );
                })}
              </div>
              {(size || color) && (
                <p className={cn("mt-2 text-xs", inStock ? "text-green-700" : "text-red-600")}>
                  {inStock ? (availableStock <= 10 ? `Only ${availableStock} left` : "In stock") : "Out of stock"}
                </p>
              )}
            </div>
          )}

          <div className="mt-6 flex items-center gap-3">
            <div className="flex items-center rounded-[var(--radius-btn)] border border-black/15">
              <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="flex h-12 w-10 items-center justify-center" aria-label="Decrease"><Minus size={15} /></button>
              <span className="w-9 text-center text-sm font-medium">{qty}</span>
              <button onClick={() => setQty((q) => Math.min(Math.max(availableStock, 1), q + 1))} className="flex h-12 w-10 items-center justify-center" aria-label="Increase"><Plus size={15} /></button>
            </div>
            <button onClick={addToBag} disabled={!canAdd}
              className="flex h-12 flex-1 items-center justify-center gap-2 rounded-[var(--radius-btn)] bg-primary text-sm font-semibold uppercase tracking-wider text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50">
              <ShoppingBag size={15} /> {!inStock ? "Out of Stock" : needSize && !size ? "Select Size" : needColor && !color ? "Select Colour" : "Add to Bag"}
            </button>
            <button onClick={buyNow} disabled={!canAdd}
              className="hidden h-12 items-center justify-center rounded-[var(--radius-btn)] bg-ink px-5 text-xs font-semibold uppercase tracking-wider text-white transition hover:opacity-90 disabled:opacity-50 sm:flex">
              Buy Now
            </button>
            <button onClick={() => toggle({ productId: product.id, slug: product.slug, name: product.name, image: imageUrl ?? "", price: unitPrice, mrp })}
              className={cn("flex h-12 w-12 items-center justify-center rounded-[var(--radius-btn)] border transition", wished ? "border-primary text-primary" : "border-black/15 text-ink hover:border-primary")}
              aria-label="Wishlist">
              <Heart size={17} fill={wished ? "currentColor" : "none"} />
            </button>
          </div>
          {payment.codEnabled && <p className="mt-2 flex items-center gap-1.5 text-[11px] text-ink-soft"><ShieldCheck size={12} /> Cash on Delivery available</p>}

          {detailRows.length > 0 && (
            <div className="mt-8 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-black/5 pt-6">
              {detailRows.map(([k, v]) => (
                <div key={k}>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-soft">{k}</p>
                  <p className="mt-0.5 text-sm text-ink">{v}</p>
                </div>
              ))}
            </div>
          )}

          <div className="mt-6 divide-y divide-black/5 rounded-[var(--radius-card)] border border-black/5 bg-white">
            <Accordion icon={<Truck size={15} />} title="Delivery & Returns">
              <p className="text-sm leading-relaxed text-ink-soft">
                {shipping.estimatedDelivery}. Shipping is {shipping.freeAbove > 0 ? `free on orders above ${formatINR(shipping.freeAbove)}` : "complimentary"}; otherwise a flat {formatINR(shipping.charge)} applies.
                {shipping.returnEligible && ` Easy ${shipping.returnDays}-day returns on unused items with original tags.`}
              </p>
            </Accordion>
            <Accordion icon={<Ruler size={15} />} title="Size & Fit">
              <p className="text-sm leading-relaxed text-ink-soft">
                {product.fit ? `This piece has a ${product.fit.toLowerCase()} fit. ` : ""}Between sizes? We recommend sizing up for comfort.{" "}
                <Link href="/size-guide" className="text-primary hover:underline">View size guide</Link>.
              </p>
            </Accordion>
            <Accordion icon={<ShieldCheck size={15} />} title="Care">
              <p className="whitespace-pre-line text-sm leading-relaxed text-ink-soft">{product.washCare ?? "Machine wash cold, gentle cycle. Do not bleach. Iron on low heat."}</p>
            </Accordion>
            {product.description && (
              <Accordion icon={<ChevronDown size={15} />} title="Product Details">
                <p className="whitespace-pre-line text-sm leading-relaxed text-ink-soft">{product.description}</p>
              </Accordion>
            )}
          </div>
        </div>
      </div>

      {/* Mobile sticky bar */}
      <div className="fixed inset-x-0 bottom-14 z-40 border-t border-black/5 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        <div className="flex items-center gap-3 px-4 py-2.5">
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium text-ink">{product.name}</p>
            <p className="text-sm font-semibold text-primary">{formatINR(unitPrice)}{mrp > unitPrice && <span className="ml-1.5 text-xs font-normal text-ink-soft line-through">{formatINR(mrp)}</span>}</p>
          </div>
          <button onClick={addToBag} disabled={!canAdd}
            className="flex h-10 items-center gap-1.5 rounded-[var(--radius-btn)] bg-primary px-4 text-[11px] font-semibold uppercase tracking-wider text-white disabled:opacity-50">
            <ShoppingBag size={13} /> {canAdd ? "Add" : "Select"}
          </button>
          <button onClick={buyNow} disabled={!canAdd}
            className="h-10 rounded-[var(--radius-btn)] bg-ink px-4 text-[11px] font-semibold uppercase tracking-wider text-white disabled:opacity-50">Buy Now</button>
        </div>
      </div>

      {lightbox && imageUrl && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/90" role="dialog" aria-modal="true">
          <button onClick={() => setLightbox(false)} className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20" aria-label="Close">
            <X size={20} />
          </button>
          {galleryImages.length > 1 && (
            <>
              <button onClick={() => setImgIdx((i) => (i - 1 + galleryImages.length) % galleryImages.length)} className="absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20" aria-label="Previous image"><ChevronLeft size={22} /></button>
              <button onClick={() => setImgIdx((i) => (i + 1) % galleryImages.length)} className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20" aria-label="Next image"><ChevronRight size={22} /></button>
            </>
          )}
          <Image src={imageUrl} alt={currentImage?.alt ?? product.name} fill className="object-contain p-4" sizes="100vw" />
          <span className="absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full bg-white/10 px-3 py-1 text-xs text-white">
            {Math.min(imgIdx, galleryImages.length - 1) + 1} / {galleryImages.length}
          </span>
        </div>
      )}
    </div>
  );
}

function Accordion({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left">
        <span className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-wider text-ink">{icon}{title}</span>
        <ChevronDown size={15} className={cn("text-ink-soft transition-transform", open && "rotate-180")} />
      </button>
      {open && <div className="px-4 pb-4">{children}</div>}
    </div>
  );
}
