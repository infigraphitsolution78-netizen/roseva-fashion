"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, MessageCircle, PackageSearch } from "lucide-react";
import { formatINR } from "@/lib/utils";

interface LastOrder { orderNumber: string; total: number; estimatedDelivery: string; whatsappMessage: string }

export function OrderSuccessClient({ orderNumber, whatsapp }: { orderNumber?: string; whatsapp: string }) {
  const [details, setDetails] = useState<LastOrder | null>(null);
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const raw = sessionStorage.getItem("roseva_last_order");
        if (raw) { const d = JSON.parse(raw) as LastOrder; if (!orderNumber || d.orderNumber === orderNumber) setDetails(d); }
      } catch {}
    }, 0);
    return () => clearTimeout(t);
  }, [orderNumber]);

  const num = details?.orderNumber ?? orderNumber;
  const waText = details?.whatsappMessage ?? `Hi ROSÉVA! I just placed order ${num ?? ""}. Please share the order confirmation.`;
  const waHref = `https://wa.me/${whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(waText)}`;

  return (
    <div className="container-x flex flex-col items-center justify-center py-20 text-center">
      <CheckCircle2 size={64} className="text-green-600" />
      <h1 className="mt-6 font-heading text-[clamp(1.6rem,4vw,2.6rem)] font-medium text-ink">Thank you for your order!</h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-soft">
        Your order has been placed successfully. We&rsquo;ve sent the details to your WhatsApp/email — our team will reach out to confirm.
      </p>
      {num && (
        <div className="mt-7 rounded-[var(--radius-card)] border border-black/5 bg-white px-8 py-5">
          <p className="text-[11px] uppercase tracking-[0.2em] text-ink-soft">Order Number</p>
          <p className="mt-1 font-heading text-xl text-primary">{num}</p>
          {details && (
            <div className="mt-3 space-y-1 text-sm text-ink-soft">
              <p>Total payable: <span className="font-semibold text-ink">{formatINR(details.total)}</span></p>
              <p>{details.estimatedDelivery}</p>
            </div>
          )}
        </div>
      )}
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        {whatsapp && (
          <a href={waHref} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-[var(--radius-btn)] bg-[#25D366] px-7 py-3.5 text-xs font-semibold uppercase tracking-widest text-white transition hover:opacity-90">
            <MessageCircle size={15} /> WhatsApp Us
          </a>
        )}
        <Link href="/track-order" className="flex items-center gap-2 rounded-[var(--radius-btn)] border border-black/15 px-7 py-3.5 text-xs font-semibold uppercase tracking-widest text-ink transition hover:border-primary hover:text-primary">
          <PackageSearch size={15} /> Track Order
        </Link>
        <Link href="/shop" className="rounded-[var(--radius-btn)] bg-primary px-7 py-3.5 text-xs font-semibold uppercase tracking-widest text-white transition hover:opacity-90">Continue Shopping</Link>
      </div>
    </div>
  );
}
