"use client";

import { useEffect, useState, useCallback } from "react";
import { api, qs, PageHeader, Table, Pagination, Spinner, Badge } from "@/components/admin/ui";

interface Log { id: string; action: string; entity: string | null; entityId: string | null; meta: unknown; createdAt: string; admin: { name: string; email: string } | null }

export default function LogsPage() {
  const [data, setData] = useState<{ logs: Log[]; total: number; page: number; pages: number } | null>(null);
  const [page, setPage] = useState(1);
  const load = useCallback(() => api<{ logs: Log[]; total: number; page: number; pages: number }>(`/api/admin/logs${qs({ page })}`).then(setData).catch(() => {}), [page]);
  useEffect(() => { load(); }, [load]);

  return (
    <div>
      <PageHeader title="Activity Logs" subtitle="Audit trail of admin actions" />
      {!data ? <div className="flex justify-center py-16"><Spinner /></div> : (
        <>
          <Table head={["Time", "Admin", "Action", "Entity", "Details"]}>
            {data.logs.map((l) => (
              <tr key={l.id} className="hover:bg-black/[0.02]">
                <td className="px-4 py-3 text-xs text-ink-soft whitespace-nowrap">{new Date(l.createdAt).toLocaleString("en-IN")}</td>
                <td className="px-4 py-3 text-sm">{l.admin?.name ?? "System"}</td>
                <td className="px-4 py-3"><Badge tone="gray">{l.action}</Badge></td>
                <td className="px-4 py-3 text-sm text-ink-soft">{l.entity ?? "—"}{l.entityId ? ` · ${l.entityId.slice(0, 8)}` : ""}</td>
                <td className="px-4 py-3 text-xs text-ink-soft max-w-xs truncate">{l.meta ? JSON.stringify(l.meta) : ""}</td>
              </tr>
            ))}
          </Table>
          <Pagination page={data.page} pages={data.pages} onPage={setPage} />
        </>
      )}
    </div>
  );
}
