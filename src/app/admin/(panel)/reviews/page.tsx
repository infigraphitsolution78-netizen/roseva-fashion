"use client";

import { useEffect, useState, useCallback } from "react";
import { api, PageHeader, Select, Badge, Table, Spinner, ConfirmDialog, useToast } from "@/components/admin/ui";
import { Star } from "lucide-react";

interface Review { id: string; customerName: string; rating: number; title: string | null; comment: string; status: string; isVerifiedPurchase: boolean; createdAt: string; product: { name: string; slug: string } }

export default function ReviewsPage() {
  const [rows, setRows] = useState<Review[] | null>(null);
  const [status, setStatus] = useState("");
  const [delId, setDelId] = useState<string | null>(null);
  const toast = useToast();

  const load = useCallback(() => api<Review[]>(`/api/admin/reviews${status ? `?status=${status}` : ""}`).then(setRows).catch(() => {}), [status]);
  useEffect(() => { load(); }, [load]);

  const moderate = async (id: string, s: string) => {
    try { await api(`/api/admin/reviews/${id}`, { method: "PUT", json: { status: s } }); toast("Updated"); load(); }
    catch (e) { toast(e instanceof Error ? e.message : "Failed", "error"); }
  };
  const remove = async () => {
    if (!delId) return;
    try { await api(`/api/admin/reviews/${delId}`, { method: "DELETE" }); toast("Deleted"); load(); }
    catch (e) { toast(e instanceof Error ? e.message : "Failed", "error"); }
  };

  const TONE: Record<string, "green" | "amber" | "red" | "gray"> = { approved: "green", pending: "amber", rejected: "red", hidden: "gray" };

  return (
    <div>
      <PageHeader title="Reviews" subtitle="Moderate customer reviews" />
      <div className="mb-4">
        <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-44">
          <option value="">All reviews</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option><option value="hidden">Hidden</option>
        </Select>
      </div>
      {!rows ? <div className="flex justify-center py-16"><Spinner /></div> : (
        <Table head={["Review", "Product", "Rating", "Status", "Actions"]}>
          {rows.map((r) => (
            <tr key={r.id} className="hover:bg-black/[0.02]">
              <td className="px-4 py-3 max-w-xs">
                <p className="text-sm font-medium text-ink">{r.customerName}{r.isVerifiedPurchase && <span className="ml-2 text-[10px] text-green-700">✓ verified</span>}</p>
                {r.title && <p className="text-xs font-medium text-ink">{r.title}</p>}
                <p className="mt-0.5 line-clamp-2 text-xs text-ink-soft">{r.comment}</p>
              </td>
              <td className="px-4 py-3 text-sm text-ink-soft">{r.product.name}</td>
              <td className="px-4 py-3">
                <span className="inline-flex items-center gap-0.5 text-xs font-medium">{r.rating}<Star size={11} className="fill-amber-400 text-amber-400" /></span>
              </td>
              <td className="px-4 py-3"><Badge tone={TONE[r.status] ?? "gray"}>{r.status}</Badge></td>
              <td className="px-4 py-3">
                <div className="flex flex-wrap gap-1">
                  {r.status !== "approved" && <button onClick={() => moderate(r.id, "approved")} className="rounded px-2 py-1 text-xs text-green-700 hover:bg-green-50">Approve</button>}
                  {r.status !== "rejected" && <button onClick={() => moderate(r.id, "rejected")} className="rounded px-2 py-1 text-xs text-red-600 hover:bg-red-50">Reject</button>}
                  {r.status !== "hidden" && <button onClick={() => moderate(r.id, "hidden")} className="rounded px-2 py-1 text-xs text-ink-soft hover:bg-black/5">Hide</button>}
                  <button onClick={() => setDelId(r.id)} className="rounded px-2 py-1 text-xs text-red-600 hover:bg-red-50">Del</button>
                </div>
              </td>
            </tr>
          ))}
        </Table>
      )}
      <ConfirmDialog open={!!delId} onClose={() => setDelId(null)} onConfirm={remove} title="Delete review" message="This review will be permanently deleted." danger />
    </div>
  );
}
