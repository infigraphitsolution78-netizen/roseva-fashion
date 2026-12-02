"use client";

import Link from "next/link";
import Image from "next/image";
import { X, Minus, Plus, Trash2, ShoppingBag } from "lucide-react";
import { cn, formatINR } from "@/lib/utils";
import { useCart } from "@/components/cart-provider";
import { useState } from "react";

export function CartDrawer() {
  const { items, isOpen, closeCart, updateQty, removeItem, subtotal, count, hydrated } = useCart();
  const [coupon, setCoupon] = useState("");
  const [couponMsg, setCouponMsg] = useState<string | null>(null);

  if (!hydrated) return null;

  const shipping = subtotal >= 999 || subtotal === 0 ? 0 : 79;
  const total = subtotal + shipping;

  const applyCoupon = async () => {
    if (!coupon.trim()) return;
    const res = await fetch("/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: coupon,
        items: items.map((i) => ({ productId: i.productId, variantId: i.variantId, size: i.size, color: i.color, quantity: i.quantity })),
      }),
    });
    const d = await res.json();
    setCouponMsg(d.success ? `✓ ${d.data.code} applied` : d.error ?? "Invalid coupon");
  };

  return (
    <>
      {isOpen && <div className="fixed inset-0 z-[85] bg-black/50 backdrop-blur-sm" onClick={closeCart} />}
      <aside
        className={cn(
          "fixed right-0 top-0 z-[86] flex h-full w-full max-w-md flex-col bg-white shadow-2xl transition-transform duration-300",
          isOpen ? "translate-x-0" : "translate-x-full"
        )}
        aria-hidden={!isOpen}
      >
        <div className="flex h-16 items-center justify-between border-b border-black/5 px-5">
          <h2 className="font-heading text-lg text-ink">Your Bag ({count})</h2>
          <button onClick={closeCart} className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-black/5" aria-label="Close bag">
            <X size={20} />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
            <ShoppingBag size={48} className="text-ink-soft/40" />
            <p className="font-heading text-xl text-ink">Your bag is empty</p>
            <p className="text-sm text-ink-soft">Beautiful things await you.</p>
            <Link href="/shop" onClick={closeCart} className="mt-2 rounded-[var(--radius-btn)] bg-primary px-8 py-3 text-xs font-semibold uppercase tracking-widest text-white hover:opacity-90">
              Continue Shopping
            </Link>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-5 py-4">
              <ul className="divide-y divide-black/5">
                {items.map((item) => (
                  <li key={`${item.productId}-${item.variantId}-${item.size}-${item.color}`} className="flex gap-4 py-4">
                    <Link href={`/product/${item.slug}`} onClick={closeCart} className="relative h-24 w-20 shrink-0 overflow-hidden rounded-lg bg-bg">
                      {item.image && <Image src={item.image} alt={item.name} fill className="object-cover" sizes="80px" />}
                    </Link>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex items-start justify-between gap-2">
                        <Link href={`/product/${item.slug}`} onClick={closeCart} className="clamp-2 text-sm font-medium text-ink hover:text-primary">
                          {item.name}
                        </Link>
                        <button
                          onClick={() => removeItem(item.productId, item.variantId, item.size, item.color)}
                          className="text-ink-soft hover:text-red-600"
                          aria-label="Remove"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                      {(item.size || item.color) && (
                        <p className="mt-0.5 text-xs text-ink-soft">
                          {[item.color, item.size && (item.size === "One Size" ? "One Size" : `Size ${item.size}`)].filter(Boolean).join(" · ")}
                        </p>
                      )}
                      <div className="mt-auto flex items-center justify-between pt-2">
                        <div className="flex items-center rounded-[var(--radius-btn)] border border-black/15">
                          <button onClick={() => updateQty(item.productId, item.quantity - 1, item.variantId, item.size, item.color)} className="flex h-8 w-8 items-center justify-center" aria-label="Decrease">
                            <Minus size={13} />
                          </button>
                          <span className="w-8 text-center text-xs">{item.quantity}</span>
                          <button onClick={() => updateQty(item.productId, item.quantity + 1, item.variantId, item.size, item.color)} className="flex h-8 w-8 items-center justify-center" aria-label="Increase">
                            <Plus size={13} />
                          </button>
                        </div>
                        <span className="text-sm font-semibold text-ink">{formatINR(item.price * item.quantity)}</span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="mt-4 flex gap-2">
                <input
                  value={coupon}
                  onChange={(e) => setCoupon(e.target.value.toUpperCase())}
                  placeholder="Coupon code"
                  className="h-11 flex-1 rounded-[var(--radius-btn)] border border-black/15 px-3 text-sm outline-none focus:border-primary"
                />
                <button onClick={applyCoupon} className="h-11 rounded-[var(--radius-btn)] border border-primary px-4 text-xs font-semibold uppercase tracking-wider text-primary hover:bg-primary hover:text-white">
                  Apply
                </button>
              </div>
              {couponMsg && <p className="mt-1 text-xs text-primary">{couponMsg}</p>}
            </div>

            <div className="border-t border-black/5 px-5 py-4">
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-ink-soft"><span>Subtotal</span><span>{formatINR(subtotal)}</span></div>
                <div className="flex justify-between text-ink-soft"><span>Shipping</span><span>{shipping === 0 ? "Free" : formatINR(shipping)}</span></div>
                <div className="flex justify-between border-t border-black/5 pt-2 text-base font-semibold text-ink"><span>Total</span><span>{formatINR(total)}</span></div>
              </div>
              <Link
                href="/checkout"
                onClick={closeCart}
                className="mt-4 flex h-12 w-full items-center justify-center rounded-[var(--radius-btn)] bg-primary text-sm font-semibold uppercase tracking-widest text-white transition hover:opacity-90"
              >
                Proceed to Checkout
              </Link>
              <button onClick={closeCart} className="mt-2 w-full py-2 text-center text-xs text-ink-soft hover:text-primary">
                Continue Shopping
              </button>
            </div>
          </>
        )}
      </aside>
    </>
  );
}
