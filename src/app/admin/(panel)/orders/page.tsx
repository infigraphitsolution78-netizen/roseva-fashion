"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { api, qs, PageHeader, Input, Select, Badge, Table, Pagination, Spinner } from "@/components/admin/ui";
import { formatINR } from "@/lib/utils";

interface OrderRow {
  id: string; orderNumber: string; customerName: string; customerPhone: string; total: number;
  status: string; paymentStatus: string; paymentMethod: string; createdAt: string;
  items: { quantity: number; product: { name: string } | null; name: string }[];
}

const TONE: Record<string, "green" | "amber" | "red" | "gray" | "rose"> = {
  pending: "amber", confirmed: "rose", processing: "rose", shipped: "rose", delivered: "green", cancelled: "red", returned: "gray",
};
const PAY_TONE: Record<string, "green" | "amber" | "red" | "gray"> = { paid: "green", pending: "amber", failed: "red", refunded: "gray" };

export default function OrdersPage() {
  const [data, setData] = useState<{ orders: OrderRow[]; total: number; page: number; pages: number } | null>(null);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  const load = useCallback(() => {
    api<{ orders: OrderRow[]; total: number; page: number; pages: number }>(`/api/admin/orders${qs({ q, status, page })}`)
      .then(setData).catch(() => {});
  }, [q, status, page]);
  useEffect(() => { const t = setTimeout(load, 300); return () => clearTimeout(t); }, [load]);

  return (
    <div>
      <PageHeader title="Orders" subtitle={`${data?.total ?? 0} total`} />
      <div className="mb-4 flex flex-wrap gap-2">
        <Input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search order #, name or phone…" className="w-72" />
        <Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="w-44">
          <option value="">All statuses</option>
          {["pending", "confirmed", "processing", "shipped", "delivered", "cancelled", "returned"].map((s) => <option key={s} value={s}>{s}</option>)}
        </Select>
      </div>
      {!data ? <div className="flex justify-center py-16"><Spinner /></div> : (
        <>
          <Table head={["Order", "Customer", "Items", "Total", "Payment", "Status", "Date"]}>
            {data.orders.map((o) => (
              <tr key={o.id} className="hover:bg-black/[0.02]">
                <td className="px-4 py-3"><Link href={`/admin/orders/${o.id}`} className="font-medium text-primary hover:underline">{o.orderNumber}</Link></td>
                <td className="px-4 py-3"><p className="font-medium text-ink">{o.customerName}</p><p className="text-[11px] text-ink-soft">{o.customerPhone}</p></td>
                <td className="px-4 py-3 text-ink-soft">{o.items.reduce((s, i) => s + i.quantity, 0)}</td>
                <td className="px-4 py-3 font-medium">{formatINR(o.total)}</td>
                <td className="px-4 py-3"><Badge tone={PAY_TONE[o.paymentStatus] ?? "gray"}>{o.paymentStatus}</Badge> <span className="text-[10px] uppercase text-ink-soft">{o.paymentMethod}</span></td>
                <td className="px-4 py-3"><Badge tone={TONE[o.status] ?? "gray"}>{o.status}</Badge></td>
                <td className="px-4 py-3 text-ink-soft">{new Date(o.createdAt).toLocaleDateString("en-IN")}</td>
              </tr>
            ))}
          </Table>
          <Pagination page={data.page} pages={data.pages} onPage={setPage} />
        </>
      )}
    </div>
  );
}
