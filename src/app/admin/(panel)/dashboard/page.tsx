"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, Card, PageHeader, Badge, Spinner, Table } from "@/components/admin/ui";
import { formatINR } from "@/lib/utils";

interface Dash {
  stats: { orders: number; products: number; customers: number; revenue: number; revenueDay: number; revenueWeek: number; revenueMonth: number; pendingOrders: number; lowStock: number; outOfStock: number; completed: number; cancelled: number };
  dailySales: { date: string; total: number; orders: number }[];
  recentOrders: { id: string; orderNumber: string; status: string; total: number; customerName: string; itemCount: number; createdAt: string }[];
  topProducts: { name: string; sold: number }[];
}

const STATUSES: Record<string, "green" | "amber" | "red" | "gray" | "rose"> = {
  delivered: "green", pending: "amber", confirmed: "rose", processing: "rose", shipped: "rose", cancelled: "red", returned: "gray",
};

export default function DashboardPage() {
  const [d, setD] = useState<Dash | null>(null);
  useEffect(() => { api<Dash>("/api/admin/dashboard").then(setD).catch(() => {}); }, []);
  if (!d) return <div className="flex justify-center py-20"><Spinner /></div>;
  const s = d.stats;
  const maxSale = Math.max(...d.dailySales.map((x) => x.total), 1);

  const cards = [
    { label: "Total Revenue", value: formatINR(s.revenue), sub: `Today ${formatINR(s.revenueDay)} · Week ${formatINR(s.revenueWeek)}` },
    { label: "Orders", value: s.orders, sub: `${s.pendingOrders} pending · ${s.completed} delivered` },
    { label: "Products", value: s.products, sub: `${s.lowStock} low stock · ${s.outOfStock} out of stock` },
    { label: "Customers", value: s.customers, sub: `${s.cancelled} cancelled/returned` },
  ];

  return (
    <div>
      <PageHeader title="Dashboard" subtitle="Store overview" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => (
          <Card key={c.label}>
            <p className="text-xs font-medium uppercase tracking-wider text-ink-soft">{c.label}</p>
            <p className="mt-1 font-heading text-2xl text-ink">{c.value}</p>
            <p className="mt-1 text-[11px] text-ink-soft">{c.sub}</p>
          </Card>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
        <Card>
          <h2 className="font-heading text-lg text-ink">Sales — Last 14 Days</h2>
          <div className="mt-4 flex h-44 items-end gap-1.5">
            {d.dailySales.map((x) => (
              <div key={x.date} className="group relative flex flex-1 flex-col items-center justify-end" title={`${x.date}: ${formatINR(x.total)} (${x.orders} orders)`}>
                <div className="w-full rounded-t bg-[#78364D]/80 transition group-hover:bg-[#78364D]" style={{ height: `${Math.max(4, (x.total / maxSale) * 150)}px` }} />
                <span className="mt-1 text-[9px] text-ink-soft">{x.date.slice(3)}</span>
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <h2 className="font-heading text-lg text-ink">Top Products</h2>
          <ul className="mt-3 space-y-2.5">
            {d.topProducts.map((p, i) => (
              <li key={i} className="flex items-center justify-between text-sm">
                <span className="min-w-0 truncate text-ink">{p.name}</span>
                <span className="ml-2 shrink-0 font-medium text-primary">{p.sold} sold</span>
              </li>
            ))}
            {d.topProducts.length === 0 && <li className="text-sm text-ink-soft">No sales yet</li>}
          </ul>
        </Card>
      </div>

      <div className="mt-6">
        <h2 className="mb-3 font-heading text-lg text-ink">Recent Orders</h2>
        <Table head={["Order", "Customer", "Items", "Total", "Status", "Date"]}>
          {d.recentOrders.map((o) => (
            <tr key={o.id} className="hover:bg-black/[0.02]">
              <td className="px-4 py-3"><Link href={`/admin/orders/${o.id}`} className="font-medium text-primary hover:underline">{o.orderNumber}</Link></td>
              <td className="px-4 py-3">{o.customerName}</td>
              <td className="px-4 py-3 text-ink-soft">{o.itemCount}</td>
              <td className="px-4 py-3 font-medium">{formatINR(o.total)}</td>
              <td className="px-4 py-3"><Badge tone={STATUSES[o.status] ?? "gray"}>{o.status}</Badge></td>
              <td className="px-4 py-3 text-ink-soft">{new Date(o.createdAt).toLocaleDateString("en-IN")}</td>
            </tr>
          ))}
        </Table>
      </div>
    </div>
  );
}
