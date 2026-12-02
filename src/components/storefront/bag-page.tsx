"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Minus, Plus, Trash2, ShoppingBag, Tag, ArrowRight } from "lucide-react";
import { formatINR } from "@/lib/utils";
import { useCart } from "@/components/cart-provider";
import type { ProductCardData } from "@/lib/storefront-types";
import type { ShippingInfo, PaymentInfo } from "./pdp-client";
import { ProductCard } from "./product-card";
import { ProductCarousel } from "@/components/sections/client-bits";

interface CouponState { code: string; discount: number; freeShipping: boolean; shippingCharge: number }

export function BagPage({ shipping, payment, suggested }: { shipping: ShippingInfo; payment: PaymentInfo; suggested: ProductCardData[] }) {
  const { items, updateQty, removeItem, subtotal, hydrated } = useCart();
  const [couponInput, setCouponInput] = useState("");
  const [coupon, setCoupon] = useState<CouponState | null>(null);
  const [couponMsg, setCouponMsg] = useState<string | null>(null);
  const [couponErr, setCouponErr] = useState<string | null>(null);
  const [applying, setApplying] = useState(false);

  const mrpTotal = items.reduce((s, i) => s + i.mrp * i.quantity, 0);
  const itemDiscount = Math.max(0, mrpTotal - subtotal);
  const baseShipping = subtotal === 0 || subtotal >= shipping.freeAbove ? 0 : shipping.charge;
  const shippingCharge = coupon ? (coupon.freeShipping ? 0 : coupon.shippingCharge) : baseShipping;
  const codCharge = payment.codEnabled ? shipping.codCharge : 0;
  const couponDiscount = coupon?.discount ?? 0;
  const total = subtotal - couponDiscount + shippingCharge + codCharge;

  const applyCoupon = async () => {
    if (!couponInput.trim() || applying) return;
    setApplying(true); setCouponErr(null); setCouponMsg(null);
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: couponInput, items: items.map((i) => ({ productId: i.productId, variantId: i.variantId, size: i.size, color: i.color, quantity: i.quantity })) }),
      });
      const d = await res.json();
      if (d.success && d.data) {
        setCoupon({ code: d.data.code, discount: d.data.discount ?? 0, freeShipping: !!d.data.freeShipping, shippingCharge: d.data.shippingCharge });
        try { sessionStorage.setItem("roseva_coupon", d.data.code); } catch {}
        setCouponMsg(`${d.data.code} applied`);
        setCouponInput("");
      } else setCouponErr(d.error ?? "Invalid coupon");
    } catch { setCouponErr("Could not apply coupon"); }
    finally { setApplying(false); }
  };

  if (!hydrated) return <div className="container-x py-10"><div className="skeleton h-8 w-40 rounded" /><div className="mt-6 grid gap-4 md:grid-cols-2">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton h-28 rounded-xl" />)}</div></div>;

  if (items.length === 0) {
    return (
      <div className="container-x flex flex-col items-center justify-center py-24 text-center">
        <ShoppingBag size={52} className="text-ink-soft/40" />
        <h1 className="mt-5 font-heading text-2xl text-ink md:text-3xl">Your bag is empty</h1>
        <p className="mt-2 text-sm text-ink-soft">Beautiful things await you.</p>
        <Link href="/shop" className="mt-7 rounded-[var(--radius-btn)] bg-primary px-10 py-3.5 text-xs font-semibold uppercase tracking-widest text-white hover:opacity-90">Continue Shopping</Link>
      </div>
    );
  }

  return (
    <div className="container-x py-6 md:py-10">
      <h1 className="font-heading text-[clamp(1.4rem,3.5vw,2.2rem)] font-medium text-ink">Your Bag <span className="text-base text-ink-soft">({items.reduce((s, i) => s + i.quantity, 0)} items)</span></h1>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div>
          <ul className="divide-y divide-black/5 rounded-[var(--radius-card)] border border-black/5 bg-white">
            {items.map((item) => (
              <li key={`${item.productId}-${item.variantId}-${item.size}-${item.color}`} className="flex gap-4 p-4 md:p-5">
                <Link href={`/product/${item.slug}`} className="relative h-28 w-24 shrink-0 overflow-hidden rounded-lg bg-bg md:h-36 md:w-28">
                  {item.image && <Image src={item.image} alt={item.name} fill className="object-cover" sizes="112px" />}
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <Link href={`/product/${item.slug}`} className="clamp-2 text-sm font-medium text-ink hover:text-primary md:text-base">{item.name}</Link>
                    <button onClick={() => removeItem(item.productId, item.variantId, item.size, item.color)} className="text-ink-soft transition hover:text-red-600" aria-label="Remove item"><Trash2 size={16} /></button>
                  </div>
                  {(item.size || item.color) && <p className="mt-1 text-xs text-ink-soft">{[item.color, item.size && (item.size === "One Size" ? "One Size" : `Size ${item.size}`)].filter(Boolean).join(" · ")}</p>}
                  {item.mrp > item.price && <p className="mt-0.5 text-xs text-ink-soft line-through">{formatINR(item.mrp)}</p>}
                  <div className="mt-auto flex items-center justify-between pt-3">
                    <div className="flex items-center rounded-[var(--radius-btn)] border border-black/15">
                      <button onClick={() => updateQty(item.productId, item.quantity - 1, item.variantId, item.size, item.color)} className="flex h-9 w-9 items-center justify-center" aria-label="Decrease"><Minus size={13} /></button>
                      <span className="w-8 text-center text-xs font-medium">{item.quantity}</span>
                      <button onClick={() => updateQty(item.productId, item.quantity + 1, item.variantId, item.size, item.color)} className="flex h-9 w-9 items-center justify-center" aria-label="Increase"><Plus size={13} /></button>
                    </div>
                    <span className="text-sm font-semibold text-ink">{formatINR(item.price * item.quantity)}</span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <Link href="/shop" className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-primary hover:underline">← Continue Shopping</Link>
        </div>

        <aside className="h-fit rounded-[var(--radius-card)] border border-black/5 bg-white p-5 lg:sticky lg:top-28">
          <h2 className="font-heading text-lg text-ink">Order Summary</h2>
          <div className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between text-ink-soft"><span>Subtotal</span><span>{formatINR(subtotal)}</span></div>
            {itemDiscount > 0 && <div className="flex justify-between text-green-700"><span>Item discount</span><span>− {formatINR(itemDiscount)}</span></div>}
            <div className="flex justify-between text-ink-soft"><span>Shipping</span><span>{shippingCharge === 0 ? "Free" : formatINR(shippingCharge)}</span></div>
            {codCharge > 0 && <div className="flex justify-between text-ink-soft"><span>COD charge</span><span>{formatINR(codCharge)}</span></div>}
            {couponDiscount > 0 && <div className="flex justify-between font-medium text-primary"><span>Coupon ({coupon?.code})</span><span>− {formatINR(couponDiscount)}</span></div>}
            <div className="flex justify-between border-t border-black/5 pt-3 text-base font-semibold text-ink"><span>Total</span><span>{formatINR(total)}</span></div>
          </div>

          {!coupon && (
            <div className="mt-4">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft" />
                  <input value={couponInput} onChange={(e) => setCouponInput(e.target.value.toUpperCase())} placeholder="Coupon code"
                    className="h-11 w-full rounded-[var(--radius-btn)] border border-black/15 pl-9 pr-3 text-sm outline-none focus:border-primary" />
                </div>
                <button onClick={applyCoupon} disabled={applying || !couponInput.trim()}
                  className="h-11 rounded-[var(--radius-btn)] border border-primary px-4 text-xs font-semibold uppercase tracking-wider text-primary transition hover:bg-primary hover:text-white disabled:opacity-50">
                  {applying ? "…" : "Apply"}
                </button>
              </div>
              {couponErr && <p className="mt-1.5 text-xs text-red-600">{couponErr}</p>}
              {couponMsg && <p className="mt-1.5 text-xs text-primary">{couponMsg}</p>}
            </div>
          )}
          {coupon && (
            <button onClick={() => { setCoupon(null); setCouponMsg(null); try { sessionStorage.removeItem("roseva_coupon"); } catch {} }}
              className="mt-3 text-[11px] font-medium text-ink-soft hover:text-red-600">Remove coupon {coupon.code}</button>
          )}

          <Link href="/checkout" className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-[var(--radius-btn)] bg-primary text-sm font-semibold uppercase tracking-widest text-white transition hover:opacity-90">
            Proceed to Checkout <ArrowRight size={15} />
          </Link>
          <p className="mt-3 text-center text-[11px] leading-relaxed text-ink-soft">{shipping.estimatedDelivery} · {shipping.returnEligible ? `${shipping.returnDays}-day easy returns` : ""}</p>
        </aside>
      </div>

      {suggested.length > 0 && (
        <section className="mt-16 border-t border-black/5 pt-10">
          <h2 className="font-heading text-2xl text-ink md:text-3xl">You May Also Like</h2>
          <div className="mt-6">
            <ProductCarousel>
              {suggested.map((p) => <div key={p.id} className="w-[42vw] max-w-[190px] shrink-0 snap-start sm:w-52"><ProductCard product={p} /></div>)}
            </ProductCarousel>
          </div>
        </section>
      )}
    </div>
  );
}
