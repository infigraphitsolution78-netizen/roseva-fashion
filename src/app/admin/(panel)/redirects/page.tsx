"use client";

import { useEffect, useState, useCallback } from "react";
import { api, PageHeader, Button, Modal, Field, Input, Table, Spinner, ConfirmDialog, useToast } from "@/components/admin/ui";

interface Redir { id: string; fromPath: string; toPath: string; isActive: boolean; hits: number; createdAt: string }
const EMPTY = { fromPath: "", toPath: "" };

export default function RedirectsPage() {
  const [rows, setRows] = useState<Redir[] | null>(null);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [delId, setDelId] = useState<string | null>(null);
  const toast = useToast();

  const load = useCallback(() => api<Redir[]>("/api/admin/redirects").then(setRows).catch(() => {}), []);
  useEffect(() => { load(); }, [load]);

  const save = async () => {
    if (!form.fromPath.trim() || !form.toPath.trim()) { toast("Both paths required", "error"); return; }
    setSaving(true);
    try { await api("/api/admin/redirects", { json: form }); toast("Redirect saved"); setModal(false); setForm(EMPTY); load(); }
    catch (e) { toast(e instanceof Error ? e.message : "Failed", "error"); }
    finally { setSaving(false); }
  };
  const remove = async () => {
    if (!delId) return;
    try { await api(`/api/admin/redirects/${delId}`, { method: "DELETE" }); toast("Deleted"); load(); }
    catch (e) { toast(e instanceof Error ? e.message : "Failed", "error"); }
  };

  return (
    <div>
      <PageHeader title="Redirects" subtitle="URL redirects for moved pages" actions={<Button onClick={() => setModal(true)}>+ New Redirect</Button>} />
      {!rows ? <div className="flex justify-center py-16"><Spinner /></div> : (
        <Table head={["From", "To", "Hits", "Actions"]}>
          {rows.map((r) => (
            <tr key={r.id} className="hover:bg-black/[0.02]">
              <td className="px-4 py-3 font-mono text-sm text-ink">{r.fromPath}</td>
              <td className="px-4 py-3 font-mono text-sm text-primary">{r.toPath}</td>
              <td className="px-4 py-3 text-ink-soft">{r.hits}</td>
              <td className="px-4 py-3"><button onClick={() => setDelId(r.id)} className="rounded px-2 py-1 text-xs text-red-600 hover:bg-red-50">Del</button></td>
            </tr>
          ))}
        </Table>
      )}
      <Modal open={modal} onClose={() => setModal(false)} title="New Redirect">
        <div className="space-y-4">
          <Field label="From path *"><Input value={form.fromPath} onChange={(e) => setForm({ ...form, fromPath: e.target.value })} placeholder="/old-page" /></Field>
          <Field label="To path *"><Input value={form.toPath} onChange={(e) => setForm({ ...form, toPath: e.target.value })} placeholder="/new-page" /></Field>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModal(false)}>Cancel</Button>
            <Button onClick={save} disabled={saving}>{saving ? "Saving…" : "Save"}</Button>
          </div>
        </div>
      </Modal>
      <ConfirmDialog open={!!delId} onClose={() => setDelId(null)} onConfirm={remove} title="Delete redirect" message="This redirect will be removed." danger />
    </div>
  );
}
