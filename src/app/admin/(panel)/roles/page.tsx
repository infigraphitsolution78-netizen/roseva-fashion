"use client";

import { useEffect, useState, useCallback } from "react";
import { api, PageHeader, Button, Modal, Field, Input, Textarea, Badge, Table, Spinner, ConfirmDialog, useToast } from "@/components/admin/ui";

interface Role { id: string; name: string; description: string | null; permissions: string[]; _count: { users: number } }
const PERMISSIONS = ["dashboard","products","categories","collections","inventory","orders","customers","coupons","offers","homepage","pages","navigation","banners","media","reviews","blog","lookbook","sizeguides","shipping","payments","theme","seo","settings","enquiries","subscribers","admins","roles","logs"];
const EMPTY = { name: "", description: "", permissions: [] as string[] };

export default function RolesPage() {
  const [rows, setRows] = useState<Role[] | null>(null);
  const [modal, setModal] = useState<{ open: boolean; editing: Role | null; form: typeof EMPTY }>({ open: false, editing: null, form: EMPTY });
  const [saving, setSaving] = useState(false);
  const [delId, setDelId] = useState<string | null>(null);
  const toast = useToast();

  const load = useCallback(() => api<Role[]>("/api/admin/roles").then(setRows).catch(() => {}), []);
  useEffect(() => { load(); }, [load]);

  const toggle = (p: string) => setModal((m) => ({
    ...m,
    form: { ...m.form, permissions: m.form.permissions.includes(p) ? m.form.permissions.filter((x) => x !== p) : [...m.form.permissions, p] },
  }));

  const save = async () => {
    if (!modal.form.name.trim()) { toast("Name required", "error"); return; }
    setSaving(true);
    try {
      if (modal.editing) await api(`/api/admin/roles/${modal.editing.id}`, { method: "PUT", json: modal.form });
      else await api("/api/admin/roles", { json: modal.form });
      toast("Saved"); setModal({ open: false, editing: null, form: EMPTY }); load();
    } catch (e) { toast(e instanceof Error ? e.message : "Failed", "error"); }
    finally { setSaving(false); }
  };
  const remove = async () => {
    if (!delId) return;
    try { await api(`/api/admin/roles/${delId}`, { method: "DELETE" }); toast("Deleted"); load(); }
    catch (e) { toast(e instanceof Error ? e.message : "Failed", "error"); }
  };

  return (
    <div>
      <PageHeader title="Roles & Permissions" subtitle="Control what each admin role can access" actions={<Button onClick={() => setModal({ open: true, editing: null, form: EMPTY })}>+ New Role</Button>} />
      {!rows ? <div className="flex justify-center py-16"><Spinner /></div> : (
        <Table head={["Role", "Permissions", "Admins", "Actions"]}>
          {rows.map((r) => (
            <tr key={r.id} className="hover:bg-black/[0.02]">
              <td className="px-4 py-3"><p className="font-medium text-ink">{r.name}</p>{r.description && <p className="text-[11px] text-ink-soft">{r.description}</p>}</td>
              <td className="px-4 py-3 text-xs text-ink-soft">{r.permissions.includes("*") ? "All" : `${r.permissions.length} modules`}</td>
              <td className="px-4 py-3">{r._count.users}</td>
              <td className="px-4 py-3">
                <div className="flex gap-1">
                  <button onClick={() => setModal({ open: true, editing: r, form: { name: r.name, description: r.description ?? "", permissions: r.permissions } })} className="rounded px-2 py-1 text-xs text-primary hover:bg-primary/5">Edit</button>
                  <button onClick={() => setDelId(r.id)} className="rounded px-2 py-1 text-xs text-red-600 hover:bg-red-50">Del</button>
                </div>
              </td>
            </tr>
          ))}
        </Table>
      )}

      <Modal open={modal.open} onClose={() => setModal({ open: false, editing: null, form: EMPTY })} title={modal.editing ? "Edit Role" : "New Role"} wide>
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Role Name *"><Input value={modal.form.name} onChange={(e) => setModal((m) => ({ ...m, form: { ...m.form, name: e.target.value } }))} /></Field>
            <Field label="Description"><Input value={modal.form.description} onChange={(e) => setModal((m) => ({ ...m, form: { ...m.form, description: e.target.value } }))} /></Field>
          </div>
          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-wider text-ink-soft">Permissions</p>
            <div className="grid max-h-72 grid-cols-2 gap-1.5 overflow-y-auto rounded-lg border border-black/5 p-3 sm:grid-cols-3">
              {PERMISSIONS.map((p) => (
                <label key={p} className="flex items-center gap-2 text-sm capitalize">
                  <input type="checkbox" className="accent-[#78364D]" checked={modal.form.permissions.includes(p)} onChange={() => toggle(p)} />{p}
                </label>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModal({ open: false, editing: null, form: EMPTY })}>Cancel</Button>
            <Button onClick={save} disabled={saving}>{saving ? "Saving…" : "Save"}</Button>
          </div>
        </div>
      </Modal>
      <ConfirmDialog open={!!delId} onClose={() => setDelId(null)} onConfirm={remove} title="Delete role" message="Roles with assigned admins cannot be deleted." danger />
    </div>
  );
}
