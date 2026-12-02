"use client";

import { useState } from "react";
import Image from "next/image";
import { Package, Search, CheckCircle2, XCircle, Truck, MapPin } from "lucide-react";
import { cn, formatINR } from "@/lib/utils";

interface TrackResult {
  orderNumber: string; status: string; paymentStatus: string; paymentMethod: string;
  createdAt: string; total: number;
  items: { name: string; size: string | null; color: string | null; image: string | null; quantity: number; price: number }[];
  shippingAddress: { name: string; phone: string; address: string; apartment: string | null; landmark: string | null; city: string; state: string; pinCode: string };
}

const FLOW = ["pending", "confirmed", "processing", "shipped", "delivered"];
const LABELS: Record<string, string> = { pending: "Order Placed", confirmed: "Confirmed", processing: "Processing", shipped: "Shipped", delivered: "Delivered", cancelled: "Cancelled", returned: "Returned" };

export function TrackOrderForm() {
  const [orderNumber, setOrderNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [result, setResult] = useState<TrackResult | null>(null);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (state === "loading") return;
    setState("loading"); setError("");
    try {
      const res = await fetch(`/api/orders/track?orderNumber=${encodeURIComponent(orderNumber.trim())}&phone=${encodeURIComponent(phone.replace(/\D/g, ""))}`);
      const d = await res.json();
      if (d.success) { setResult(d.data); setState("done"); }
      else { setError(d.error ?? "Order not found"); setState("error"); }
    } catch { setError("Network error. Please try again."); setState("error"); }
  };

  const statusIdx = result ? FLOW.indexOf(result.status) : -1;
  const isCancelled = result?.status === "cancelled" || result?.status === "returned";

  return (
    <div className="container-x py-6 md:py-10">
      <div className="mx-auto max-w-xl">
        <h1 className="text-center font-heading text-[clamp(1.4rem,3.5vw,2.2rem)] font-medium text-ink">Track Your Order</h1>
        <p className="mt-2 text-center text-sm text-ink-soft">Enter your order number and the mobile number used at checkout.</p>
        <form onSubmit={submit} className="mt-7 rounded-[var(--radius-card)] border border-black/5 bg-white p-5 md:p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink-soft">Order Number</label>
              <input required value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} placeholder="RV-20250101-1234"
                className="h-12 w-full rounded-[var(--radius-btn)] border border-black/15 bg-white px-4 text-sm uppercase outline-none focus:border-primary" />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink-soft">Mobile Number</label>
              <input required inputMode="numeric" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="98765 43210"
                className="h-12 w-full rounded-[var(--radius-btn)] border border-black/15 bg-white px-4 text-sm outline-none focus:border-primary" />
            </div>
          </div>
          {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
          <button type="submit" disabled={state === "loading"}
            className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-[var(--radius-btn)] bg-primary text-xs font-semibold uppercase tracking-widest text-white hover:opacity-90 disabled:opacity-60">
            <Search size={15} /> {state === "loading" ? "Tracking…" : "Track Order"}
          </button>
        </form>

        {state === "done" && result && (
          <div className="mt-6 rounded-[var(--radius-card)] border border-black/5 bg-white p-5 md:p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-wider text-ink-soft">Order</p>
                <p className="font-heading text-lg text-ink">{result.orderNumber}</p>
              </div>
              <span className={cn("rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-wider", isCancelled ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700")}>
                {LABELS[result.status] ?? result.status}
              </span>
            </div>

            <div className="mt-6">
              <div className="flex items-start">
                {FLOW.map((s, i) => {
                  const done = !isCancelled && i <= statusIdx;
                  return (
                    <div key={s} className="flex flex-1 flex-col items-center">
                      <div className={cn("flex h-8 w-8 items-center justify-center rounded-full border-2", done ? "border-primary bg-primary text-white" : "border-black/15 bg-white text-ink-soft/40")}>
                        {done ? <CheckCircle2 size={14} /> : i === 0 ? <Package size={13} /> : i === 3 ? <Truck size={13} /> : <span className="text-[10px]">{i + 1}</span>}
                      </div>
                      {i < FLOW.length - 1 && <div className={cn("mt-1 h-0.5 w-full", i < statusIdx && !isCancelled ? "bg-primary" : "bg-black/10")} />}
                    </div>
                  );
                })}
              </div>
              <div className="mt-2 flex">
                {FLOW.map((s) => <span key={s} className="flex-1 text-center text-[10px] text-ink-soft">{LABELS[s]}</span>)}
              </div>
            </div>
            {isCancelled && (
              <p className="mt-4 flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2.5 text-xs text-red-700"><XCircle size={14} /> This order was {result.status}. Contact support for help.</p>
            )}

            <div className="mt-6 space-y-3 border-t border-black/5 pt-4">
              {result.items.map((it, i) => (
                <div key={i} className="flex items-center gap-3">
                  <span className="relative h-12 w-10 shrink-0 overflow-hidden rounded-md bg-bg">
                    {it.image && <Image src={it.image} alt={it.name} fill className="object-cover" sizes="40px" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="clamp-1 block text-xs font-medium text-ink">{it.name}</span>
                    <span className="text-[11px] text-ink-soft">{[it.color, it.size && (it.size === "One Size" ? "One Size" : `Size ${it.size}`)].filter(Boolean).join(" · ")} × {it.quantity}</span>
                  </span>
                  <span className="text-xs font-semibold text-ink">{formatINR(it.price * it.quantity)}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 flex items-start justify-between gap-4 border-t border-black/5 pt-4 text-sm">
              <div className="flex items-start gap-2 text-xs text-ink-soft">
                <MapPin size={14} className="mt-0.5 shrink-0" />
                <span>{result.shippingAddress.name}, {result.shippingAddress.address}{result.shippingAddress.apartment ? `, ${result.shippingAddress.apartment}` : ""}, {result.shippingAddress.city}, {result.shippingAddress.state} — {result.shippingAddress.pinCode}</span>
              </div>
              <span className="shrink-0 text-sm font-semibold text-ink">{formatINR(result.total)}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
