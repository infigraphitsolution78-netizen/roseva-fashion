"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Lock, ShoppingBag } from "lucide-react";
import { formatINR } from "@/lib/utils";
import { useCart } from "@/components/cart-provider";
import type { ShippingInfo, PaymentInfo } from "./pdp-client";

const inputCls = "h-12 w-full rounded-[var(--radius-btn)] border border-black/15 bg-white px-4 text-[15px] outline-none transition focus:border-primary";
const labelCls = "mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink-soft";

export function CheckoutForm({ shipping, payment }: { shipping: ShippingInfo; payment: PaymentInfo }) {
  const { items, subtotal, hydrated, clearCart } = useCart();
  const router = useRouter();
  const [form, setForm] = useState({ name: "", phone: "", email: "", address: "", apartment: "", landmark: "", city: "", state: "", pin: "", notes: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [paymentMethod, setPaymentMethod] = useState<"cod" | "online">(payment.codEnabled ? "cod" : "online");
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const mrpTotal = items.reduce((s, i) => s + i.mrp * i.quantity, 0);
  const itemDiscount = Math.max(0, mrpTotal - subtotal);
  const shippingCharge = subtotal >= shipping.freeAbove ? 0 : shipping.charge;
  const codCharge = paymentMethod === "cod" && payment.codEnabled ? shipping.codCharge : 0;
  const total = subtotal + shippingCharge + codCharge;

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const validate = () => {
    const e: Record<string, string> = {};
    if (form.name.trim().length < 2) e.name = "Enter your full name";
    if (form.phone.replace(/\D/g, "").length < 10) e.phone = "Enter a valid 10-digit mobile number";
    if (form.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) e.email = "Enter a valid email";
    if (form.address.trim().length < 5) e.address = "Enter your full address";
    if (form.city.trim().length < 2) e.city = "Enter city";
    if (form.state.trim().length < 2) e.state = "Enter state";
    if (!/^[1-9]\d{5}$/.test(form.pin.trim())) e.pin = "Enter a valid 6-digit PIN code";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate() || submitting) return;
    setSubmitting(true); setServerError(null);
    try {
      const res = await fetch("/api/orders", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: form.name.trim(), customerPhone: form.phone.replace(/\D/g, ""),
          customerEmail: form.email.trim() || undefined,
          address: form.address.trim(), apartment: form.apartment.trim() || undefined,
          landmark: form.landmark.trim() || undefined, city: form.city.trim(), state: form.state.trim(),
          pinCode: form.pin.trim(), notes: form.notes.trim() || undefined,
          paymentMethod, couponCode: (() => { try { return sessionStorage.getItem("roseva_coupon") ?? undefined; } catch { return undefined; } })(),
          items: items.map((i) => ({ productId: i.productId, variantId: i.variantId, size: i.size, color: i.color, quantity: i.quantity })),
        }),
      });
      const d = await res.json();
      if (!res.ok || !d.success) { setServerError(d.error ?? "Could not place your order. Please try again."); setSubmitting(false); return; }
      try { sessionStorage.setItem("roseva_last_order", JSON.stringify(d.data)); sessionStorage.removeItem("roseva_coupon"); } catch {}
      clearCart();
      router.push(`/order-success?order=${encodeURIComponent(d.data.orderNumber)}`);
    } catch { setServerError("Network error. Please try again."); setSubmitting(false); }
  };

  if (!hydrated) return <div className="container-x py-10"><div className="skeleton h-96 rounded-xl" /></div>;

  if (items.length === 0) {
    return (
      <div className="container-x flex flex-col items-center justify-center py-24 text-center">
        <ShoppingBag size={52} className="text-ink-soft/40" />
        <h1 className="mt-5 font-heading text-2xl text-ink">Your bag is empty</h1>
        <Link href="/shop" className="mt-7 rounded-[var(--radius-btn)] bg-primary px-10 py-3.5 text-xs font-semibold uppercase tracking-widest text-white hover:opacity-90">Continue Shopping</Link>
      </div>
    );
  }

  return (
    <div className="container-x py-6 md:py-10">
      <h1 className="font-heading text-[clamp(1.4rem,3.5vw,2.2rem)] font-medium text-ink">Checkout</h1>
      <form onSubmit={submit} className="mt-6 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <section className="rounded-[var(--radius-card)] border border-black/5 bg-white p-5 md:p-6">
            <h2 className="font-heading text-lg text-ink">Contact & Delivery</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div><label className={labelCls}>Full Name *</label><input required value={form.name} onChange={set("name")} className={inputCls} placeholder="Priya Sharma" />{errors.name && <p className="mt-1 text-xs text-red-600">{errors.name}</p>}</div>
              <div><label className={labelCls}>Mobile Number *</label><input required inputMode="numeric" value={form.phone} onChange={set("phone")} className={inputCls} placeholder="98765 43210" />{errors.phone && <p className="mt-1 text-xs text-red-600">{errors.phone}</p>}</div>
              <div className="sm:col-span-2"><label className={labelCls}>Email (optional)</label><input type="email" value={form.email} onChange={set("email")} className={inputCls} placeholder="you@example.com" />{errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}</div>
              <div className="sm:col-span-2"><label className={labelCls}>Address *</label><input required value={form.address} onChange={set("address")} className={inputCls} placeholder="House no, street, area" />{errors.address && <p className="mt-1 text-xs text-red-600">{errors.address}</p>}</div>
              <div><label className={labelCls}>Apartment / Hire No.</label><input value={form.apartment} onChange={set("apartment")} className={inputCls} placeholder="Optional" /></div>
              <div><label className={labelCls}>Landmark</label><input value={form.landmark} onChange={set("landmark")} className={inputCls} placeholder="Optional" /></div>
              <div><label className={labelCls}>City *</label><input required value={form.city} onChange={set("city")} className={inputCls} placeholder="Mumbai" />{errors.city && <p className="mt-1 text-xs text-red-600">{errors.city}</p>}</div>
              <div><label className={labelCls}>State *</label><input required value={form.state} onChange={set("state")} className={inputCls} placeholder="Maharashtra" />{errors.state && <p className="mt-1 text-xs text-red-600">{errors.state}</p>}</div>
              <div><label className={labelCls}>PIN Code *</label><input required inputMode="numeric" maxLength={6} value={form.pin} onChange={set("pin")} className={inputCls} placeholder="400001" />{errors.pin && <p className="mt-1 text-xs text-red-600">{errors.pin}</p>}</div>
              <div className="sm:col-span-2"><label className={labelCls}>Order Notes (optional)</label><textarea rows={3} value={form.notes} onChange={set("notes")} className="w-full rounded-[var(--radius-btn)] border border-black/15 bg-white px-4 py-3 text-[15px] outline-none transition focus:border-primary" placeholder="Delivery instructions…" /></div>
            </div>
          </section>

          <section className="rounded-[var(--radius-card)] border border-black/5 bg-white p-5 md:p-6">
            <h2 className="font-heading text-lg text-ink">Payment Method</h2>
            <div className="mt-4 space-y-3">
              <label className={`flex items-center gap-3 rounded-lg border p-4 transition ${paymentMethod === "cod" ? "border-primary bg-primary/5" : "border-black/10"} ${!payment.codEnabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}>
                <input type="radio" name="pm" checked={paymentMethod === "cod"} disabled={!payment.codEnabled} onChange={() => setPaymentMethod("cod")} className="accent-[#78364D]" />
                <span className="text-sm font-medium text-ink">Cash on Delivery{payment.codEnabled && shipping.codCharge > 0 ? ` (+${formatINR(shipping.codCharge)})` : ""}</span>
                {!payment.codEnabled && <span className="ml-auto text-[11px] text-ink-soft">Unavailable</span>}
              </label>
              <label className={`flex items-center gap-3 rounded-lg border p-4 transition ${paymentMethod === "online" ? "border-primary bg-primary/5" : "border-black/10"} ${!payment.onlineEnabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}>
                <input type="radio" name="pm" checked={paymentMethod === "online"} disabled={!payment.onlineEnabled} onChange={() => setPaymentMethod("online")} className="accent-[#78364D]" />
                <span className="text-sm font-medium text-ink">Online Payment</span>
                {!payment.onlineEnabled && <span className="ml-auto text-[11px] text-ink-soft">Coming soon</span>}
              </label>
            </div>
            {paymentMethod === "online" && !payment.onlineEnabled && (
              <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">Online payments are not yet enabled. Please choose Cash on Delivery.</p>
            )}
          </section>
        </div>

        <aside className="h-fit rounded-[var(--radius-card)] border border-black/5 bg-white p-5 lg:sticky lg:top-28">
          <h2 className="font-heading text-lg text-ink">Order Summary</h2>
          <ul className="mt-4 max-h-64 space-y-3 overflow-y-auto">
            {items.map((i) => (
              <li key={`${i.productId}-${i.variantId}-${i.size}-${i.color}`} className="flex gap-3">
                <span className="relative h-16 w-14 shrink-0 overflow-hidden rounded-lg bg-bg">
                  {i.image && <Image src={i.image} alt={i.name} fill className="object-cover" sizes="56px" />}
                  <span className="absolute -right-0 -top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-ink px-1 text-[9px] font-bold text-white">{i.quantity}</span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="clamp-2 block text-xs font-medium text-ink">{i.name}</span>
                  {(i.size || i.color) && <span className="text-[11px] text-ink-soft">{[i.color, i.size && (i.size === "One Size" ? "One Size" : `Size ${i.size}`)].filter(Boolean).join(" · ")}</span>}
                </span>
                <span className="text-xs font-semibold text-ink">{formatINR(i.price * i.quantity)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 space-y-2 border-t border-black/5 pt-3 text-sm">
            <div className="flex justify-between text-ink-soft"><span>Subtotal</span><span>{formatINR(subtotal)}</span></div>
            {itemDiscount > 0 && <div className="flex justify-between text-green-700"><span>Item discount</span><span>− {formatINR(itemDiscount)}</span></div>}
            <div className="flex justify-between text-ink-soft"><span>Shipping</span><span>{shippingCharge === 0 ? "Free" : formatINR(shippingCharge)}</span></div>
            {codCharge > 0 && <div className="flex justify-between text-ink-soft"><span>COD charge</span><span>{formatINR(codCharge)}</span></div>}
            <div className="flex justify-between border-t border-black/5 pt-2.5 text-base font-semibold text-ink"><span>Total</span><span>{formatINR(total)}</span></div>
          </div>
          {serverError && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{serverError}</p>}
          <button type="submit" disabled={submitting || (!payment.codEnabled && !payment.onlineEnabled)}
            className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-[var(--radius-btn)] bg-primary text-sm font-semibold uppercase tracking-widest text-white transition hover:opacity-90 disabled:opacity-50">
            <Lock size={14} /> {submitting ? "Placing Order…" : `Place Order · ${formatINR(total)}`}
          </button>
          <p className="mt-3 text-center text-[11px] text-ink-soft">Guest checkout — no account needed.</p>
        </aside>
      </form>
    </div>
  );
}
