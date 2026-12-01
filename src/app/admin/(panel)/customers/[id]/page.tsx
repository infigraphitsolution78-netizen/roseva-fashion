"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { api, PageHeader, Card, Badge, Table, Spinner } from "@/components/admin/ui";
import { formatINR } from "@/lib/utils";

interface Detail {
  id: string; name: string; phone: string | null; email: string | null; createdAt: string;
  addresses: { id: string; fullName: string; address: string; city: string; state: string; pinCode: string }[];
  orders: { id: string; orderNumber: string; status: string; total: number; createdAt: string; items: { name: string; quantity: number }[] }[];
}

export default function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [c, setC] = useState<Detail | null>(null);
  useEffect(() => { api<Detail>(`/api/admin/customers/${id}`).then(setC).catch(() => {}); }, [id]);
  if (!c) return <div className="flex justify-center py-20"><Spinner /></div>;
  const spent = c.orders.filter((o) => o.status !== "cancelled" && o.status !== "returned").reduce((s, o) => s + o.total, 0);
  return (
    <div>
      <PageHeader title={c.name} subtitle={`${c.phone ?? ""} ${c.email ? "· " + c.email : ""}`} />
      <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
        <Card>
          <h2 className="font-heading text-lg text-ink">Details</h2>
          <div className="mt-3 space-y-2 text-sm">
            <p className="text-ink-soft">Orders: <span className="font-medium text-ink">{c.orders.length}</span></p>
            <p className="text-ink-soft">Total spent: <span className="font-medium text-ink">{formatINR(spent)}</span></p>
            <p className="text-ink-soft">Customer since: <span className="font-medium text-ink">{new Date(c.createdAt).toLocaleDateString("en-IN")}</span></p>
          </div>
          {c.addresses.length > 0 && (
            <div className="mt-4 border-t border-black/5 pt-3">
              <h3 className="text-xs font-semibold uppercase text-ink-soft">Saved Addresses</h3>
              <ul className="mt-2 space-y-2 text-xs text-ink">
                {c.addresses.map((a) => <li key={a.id}>{a.fullName} — {a.address}, {a.city}, {a.state} {a.pinCode}</li>)}
              </ul>
            </div>
          )}
        </Card>
        <Card>
          <h2 className="font-heading text-lg text-ink">Order History</h2>
          <div className="mt-3">
            <Table head={["Order", "Items", "Total", "Status", "Date"]}>
              {c.orders.map((o) => (
                <tr key={o.id}>
                  <td className="px-4 py-3 font-medium">{o.orderNumber}</td>
                  <td className="px-4 py-3 text-ink-soft">{o.items.reduce((s, i) => s + i.quantity, 0)}</td>
                  <td className="px-4 py-3 font-medium">{formatINR(o.total)}</td>
                  <td className="px-4 py-3"><Badge tone={o.status === "delivered" ? "green" : o.status === "cancelled" ? "red" : "amber"}>{o.status}</Badge></td>
                  <td className="px-4 py-3 text-ink-soft">{new Date(o.createdAt).toLocaleDateString("en-IN")}</td>
                </tr>
              ))}
            </Table>
          </div>
        </Card>
      </div>
    </div>
  );
}
