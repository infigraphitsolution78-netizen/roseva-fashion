"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { api, PageHeader, Card, Badge, Button, Select, Textarea, Spinner, useToast } from "@/components/admin/ui";
import { formatINR } from "@/lib/utils";

interface OrderDetail {
  id: string; orderNumber: string; customerName: string; customerPhone: string; customerEmail: string | null;
  address: string; apartment: string | null; landmark: string | null; city: string; state: string; pinCode: string;
  status: string; paymentMethod: string; paymentStatus: string; couponCode: string | null;
  subtotal: number; discount: number; shippingCharge: number; codCharge: number; total: number; notes: string | null;
  createdAt: string; items: { id: string; name: string; size: string | null; color: string | null; image: string | null; price: number; quantity: number; total: number }[];
}

const STATUSES = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled", "returned"];

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [o, setO] = useState<OrderDetail | null>(null);
  const [status, setStatus] = useState("");
  const [payStatus, setPayStatus] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  useEffect(() => {
    api<OrderDetail>(`/api/admin/orders/${id}`).then((d) => {
      setO(d); setStatus(d.status); setPayStatus(d.paymentStatus); setNotes(d.notes ?? "");
    }).catch(() => {});
  }, [id]);

  if (!o) return <div className="flex justify-center py-20"><Spinner /></div>;

  const save = async () => {
    setSaving(true);
    try {
      await api(`/api/admin/orders/${id}`, { method: "PUT", json: { status, paymentStatus: payStatus, notes } });
      toast("Order updated");
    } catch (e) { toast(e instanceof Error ? e.message : "Failed", "error"); }
    finally { setSaving(false); }
  };

  return (
    <div>
      <PageHeader title={o.orderNumber} subtitle={`Placed ${new Date(o.createdAt).toLocaleString("en-IN")}`} actions={<Badge tone={o.status === "delivered" ? "green" : o.status === "cancelled" ? "red" : "amber"}>{o.status}</Badge>} />
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Card>
            <h2 className="font-heading text-lg text-ink">Items</h2>
            <ul className="mt-3 divide-y divide-black/5">
              {o.items.map((i) => (
                <li key={i.id} className="flex items-center gap-4 py-3">
                  <div className="h-14 w-11 shrink-0 overflow-hidden rounded bg-black/[0.04]">
                    {i.image && <img src={i.image} alt="" className="h-full w-full object-cover" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-ink">{i.name}</p>
                    <p className="text-xs text-ink-soft">{[i.color, i.size && (i.size === "One Size" ? "One Size" : `Size ${i.size}`)].filter(Boolean).join(" · ")} × {i.quantity}</p>
                  </div>
                  <span className="text-sm font-semibold">{formatINR(i.total)}</span>
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <h2 className="font-heading text-lg text-ink">Customer & Delivery</h2>
            <div className="mt-3 grid gap-4 text-sm sm:grid-cols-2">
              <div><p className="text-xs uppercase text-ink-soft">Name</p><p className="mt-0.5 text-ink">{o.customerName}</p></div>
              <div><p className="text-xs uppercase text-ink-soft">Phone</p><p className="mt-0.5 text-ink">{o.customerPhone}</p></div>
              {o.customerEmail && <div className="sm:col-span-2"><p className="text-xs uppercase text-ink-soft">Email</p><p className="mt-0.5 text-ink">{o.customerEmail}</p></div>}
              <div className="sm:col-span-2"><p className="text-xs uppercase text-ink-soft">Address</p>
                <p className="mt-0.5 text-ink">{o.address}{o.apartment ? `, ${o.apartment}` : ""}{o.landmark ? `, ${o.landmark}` : ""}, {o.city}, {o.state} — {o.pinCode}</p>
              </div>
            </div>
          </Card>

          <Card>
            <h2 className="font-heading text-lg text-ink">Update Order</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field2 label="Status">
                <Select value={status} onChange={(e) => setStatus(e.target.value)}>
                  {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </Select>
              </Field2>
              <Field2 label="Payment Status">
                <Select value={payStatus} onChange={(e) => setPayStatus(e.target.value)}>
                  {["pending", "paid", "failed", "refunded"].map((s) => <option key={s} value={s}>{s}</option>)}
                </Select>
              </Field2>
            </div>
            <div className="mt-4">
              <Field2 label="Internal Notes"><Textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Order notes…" /></Field2>
            </div>
            <Button className="mt-4" onClick={save} disabled={saving}>{saving ? "Saving…" : "Save Changes"}</Button>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <h2 className="font-heading text-lg text-ink">Summary</h2>
            <div className="mt-3 space-y-2 text-sm">
              <Row2 k="Subtotal" v={formatINR(o.subtotal)} />
              {o.discount > 0 && <Row2 k="Discount" v={`− ${formatINR(o.discount)}`} green />}
              <Row2 k="Shipping" v={o.shippingCharge === 0 ? "Free" : formatINR(o.shippingCharge)} />
              {o.codCharge > 0 && <Row2 k="COD charge" v={formatINR(o.codCharge)} />}
              {o.couponCode && <Row2 k="Coupon" v={o.couponCode} />}
              <div className="flex justify-between border-t border-black/5 pt-2 font-semibold"><span>Total</span><span>{formatINR(o.total)}</span></div>
              <Row2 k="Payment" v={`${o.paymentMethod.toUpperCase()} · ${o.paymentStatus}`} />
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Field2({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><span className="mb-1 block text-xs font-medium text-ink-soft">{label}</span>{children}</label>;
}
function Row2({ k, v, green }: { k: string; v: string; green?: boolean }) {
  return <div className={`flex justify-between ${green ? "text-green-700" : "text-ink-soft"}`}><span>{k}</span><span>{v}</span></div>;
}
