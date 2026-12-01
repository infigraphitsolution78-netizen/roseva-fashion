"use client";

import { useEffect, useState, useCallback } from "react";
import { api, qs, PageHeader, Input, Table, Pagination, Spinner, Badge } from "@/components/admin/ui";
import { formatINR } from "@/lib/utils";

interface Cust { id: string; name: string; phone: string | null; email: string | null; createdAt: string; orderCount: number; totalSpent: number }

export default function CustomersPage() {
  const [data, setData] = useState<{ customers: Cust[]; total: number; page: number; pages: number } | null>(null);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const load = useCallback(() => {
    api<{ customers: Cust[]; total: number; page: number; pages: number }>(`/api/admin/customers${qs({ q, page })}`).then(setData).catch(() => {});
  }, [q, page]);
  useEffect(() => { const t = setTimeout(load, 300); return () => clearTimeout(t); }, [load]);

  return (
    <div>
      <PageHeader title="Customers" subtitle={`${data?.total ?? 0} total`} />
      <Input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search name, phone or email…" className="mb-4 w-72" />
      {!data ? <div className="flex justify-center py-16"><Spinner /></div> : (
        <>
          <Table head={["Customer", "Contact", "Orders", "Total Spent", "Since"]}>
            {data.customers.map((c) => (
              <tr key={c.id} className="hover:bg-black/[0.02]">
                <td className="px-4 py-3 font-medium text-ink">{c.name}</td>
                <td className="px-4 py-3 text-ink-soft">{c.phone ?? "—"}<br />{c.email ?? ""}</td>
                <td className="px-4 py-3">{c.orderCount > 0 ? <Badge tone="green">{c.orderCount}</Badge> : "—"}</td>
                <td className="px-4 py-3 font-medium">{formatINR(c.totalSpent)}</td>
                <td className="px-4 py-3 text-ink-soft">{new Date(c.createdAt).toLocaleDateString("en-IN")}</td>
              </tr>
            ))}
          </Table>
          <Pagination page={data.page} pages={data.pages} onPage={setPage} />
        </>
      )}
    </div>
  );
}
