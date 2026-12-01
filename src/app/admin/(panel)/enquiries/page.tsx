"use client";

import { useEffect, useState, useCallback } from "react";
import { api, PageHeader, Select, Badge, Card, Spinner, useToast } from "@/components/admin/ui";

interface Enq { id: string; name: string; email: string | null; phone: string | null; subject: string | null; message: string; isRead: boolean; createdAt: string }

export default function EnquiriesPage() {
  const [rows, setRows] = useState<Enq[] | null>(null);
  const [filter, setFilter] = useState("");
  const toast = useToast();
  const load = useCallback(() => api<Enq[]>(`/api/admin/enquiries${filter === "unread" ? "?unread=1" : ""}`).then(setRows).catch(() => {}), [filter]);
  useEffect(() => { load(); }, [load]);

  const markRead = async (e: Enq) => {
    if (e.isRead) return;
    try { await api(`/api/admin/enquiries/${e.id}`, { method: "PUT", json: { isRead: true } }); load(); }
    catch { toast("Failed", "error"); }
  };

  return (
    <div>
      <PageHeader title="Contact Enquiries" />
      <div className="mb-4"><Select value={filter} onChange={(e) => setFilter(e.target.value)} className="w-44">
        <option value="">All enquiries</option><option value="unread">Unread only</option>
      </Select></div>
      {!rows ? <div className="flex justify-center py-16"><Spinner /></div> : rows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-black/10 py-16 text-center text-sm text-ink-soft">No enquiries yet.</div>
      ) : (
        <div className="space-y-3">
          {rows.map((e) => (
            <Card key={e.id} className={e.isRead ? "opacity-70" : "border-[#78364D]/30"}>
              <button className="w-full text-left" onClick={() => markRead(e)}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-medium text-ink">{e.name} {!e.isRead && <Badge tone="rose">New</Badge>}</p>
                    <p className="text-xs text-ink-soft">{[e.email, e.phone, e.subject].filter(Boolean).join(" · ")}</p>
                  </div>
                  <span className="text-[11px] text-ink-soft">{new Date(e.createdAt).toLocaleString("en-IN")}</span>
                </div>
                <p className="mt-2 whitespace-pre-line text-sm text-ink-soft">{e.message}</p>
              </button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
