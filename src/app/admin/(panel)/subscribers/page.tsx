"use client";

import { useEffect, useState, useCallback } from "react";
import { api, qs, PageHeader, Input, Table, Spinner, ConfirmDialog, useToast } from "@/components/admin/ui";

interface Sub { id: string; email: string; isActive: boolean; createdAt: string }

export default function SubscribersPage() {
  const [rows, setRows] = useState<Sub[] | null>(null);
  const [q, setQ] = useState("");
  const [delId, setDelId] = useState<string | null>(null);
  const toast = useToast();
  const load = useCallback(() => api<Sub[]>(`/api/admin/subscribers${qs({ q })}`).then(setRows).catch(() => {}), [q]);
  useEffect(() => { const t = setTimeout(load, 300); return () => clearTimeout(t); }, [load]);
  const remove = async () => {
    if (!delId) return;
    try { await api(`/api/admin/subscribers/${delId}`, { method: "DELETE" }); toast("Removed"); load(); }
    catch (e) { toast(e instanceof Error ? e.message : "Failed", "error"); }
  };

  return (
    <div>
      <PageHeader title="Newsletter Subscribers" subtitle={`${rows?.length ?? 0} subscribers`} />
      <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search email…" className="mb-4 w-72" />
      {!rows ? <div className="flex justify-center py-16"><Spinner /></div> : (
        <Table head={["Email", "Status", "Subscribed", "Actions"]}>
          {rows.map((s) => (
            <tr key={s.id} className="hover:bg-black/[0.02]">
              <td className="px-4 py-3 font-medium text-ink">{s.email}</td>
              <td className="px-4 py-3">{s.isActive ? <span className="text-xs text-green-700">Active</span> : <span className="text-xs text-ink-soft">Unsubscribed</span>}</td>
              <td className="px-4 py-3 text-ink-soft">{new Date(s.createdAt).toLocaleDateString("en-IN")}</td>
              <td className="px-4 py-3"><button onClick={() => setDelId(s.id)} className="rounded px-2 py-1 text-xs text-red-600 hover:bg-red-50">Remove</button></td>
            </tr>
          ))}
        </Table>
      )}
      <ConfirmDialog open={!!delId} onClose={() => setDelId(null)} onConfirm={remove} title="Remove subscriber" message="This email will be removed from the newsletter list." danger />
    </div>
  );
}
