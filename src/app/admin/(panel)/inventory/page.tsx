"use client";

import { useEffect, useState, useCallback } from "react";
import { api, PageHeader, Input, Select, Badge, Table, Spinner, useToast } from "@/components/admin/ui";
import { formatINR } from "@/lib/utils";

interface Row { id: string; productId: string; productName: string; productSku: string | null; size: string | null; color: string | null; sku: string | null; stock: number; price: number | null; isActive: boolean; image: string | null }

export default function InventoryPage() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [filter, setFilter] = useState("");
  const [q, setQ] = useState("");
  const toast = useToast();

  const load = useCallback(() => {
    api<Row[]>(`/api/admin/inventory${filter ? `?stock=${filter}` : ""}`).then(setRows).catch(() => {});
  }, [filter]);
  useEffect(() => { load(); }, [load]);

  const update = async (id: string, patch: Record<string, unknown>) => {
    try { await api("/api/admin/inventory", { method: "PATCH", json: { id, ...patch } }); toast("Updated"); load(); }
    catch (e) { toast(e instanceof Error ? e.message : "Failed", "error"); }
  };

  const filtered = (rows ?? []).filter((r) =>
    !q || r.productName.toLowerCase().includes(q.toLowerCase()) || (r.sku ?? "").toLowerCase().includes(q.toLowerCase())
  );

  return (
    <div>
      <PageHeader title="Inventory" subtitle="Stock levels across all variants" />
      <div className="mb-4 flex flex-wrap gap-2">
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search product or SKU…" className="w-64" />
        <Select value={filter} onChange={(e) => setFilter(e.target.value)} className="w-44">
          <option value="">All stock</option><option value="low">Low stock (≤5)</option><option value="out">Out of stock</option>
        </Select>
      </div>
      {!rows ? <div className="flex justify-center py-16"><Spinner /></div> : (
        <Table head={["Product", "Variant", "SKU", "Stock", "Price", "Active"]}>
          {filtered.map((r) => (
            <tr key={r.id} className="hover:bg-black/[0.02]">
              <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-8 shrink-0 overflow-hidden rounded bg-black/[0.04]">
                    {r.image && <img src={r.image} alt="" className="h-full w-full object-cover" />}
                  </div>
                  <span className="font-medium text-ink">{r.productName}</span>
                </div>
              </td>
              <td className="px-4 py-3 text-ink-soft">{[r.color, r.size && (r.size === "One Size" ? "One Size" : `Size ${r.size}`)].filter(Boolean).join(" · ") || "—"}</td>
              <td className="px-4 py-3 text-xs text-ink-soft">{r.sku ?? r.productSku ?? "—"}</td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-2">
                  <Input type="number" defaultValue={r.stock} min={0}
                    onBlur={(e) => { const v = Number(e.target.value); if (v !== r.stock) update(r.id, { stock: v }); }}
                    className="h-8 w-20" />
                  {r.stock <= 0 ? <Badge tone="red">Out</Badge> : r.stock <= 5 ? <Badge tone="amber">Low</Badge> : null}
                </div>
              </td>
              <td className="px-4 py-3 text-ink-soft">{r.price != null ? formatINR(r.price) : "—"}</td>
              <td className="px-4 py-3">
                <button onClick={() => update(r.id, { isActive: !r.isActive })}>
                  <Badge tone={r.isActive ? "green" : "gray"}>{r.isActive ? "Active" : "Off"}</Badge>
                </button>
              </td>
            </tr>
          ))}
        </Table>
      )}
    </div>
  );
}
