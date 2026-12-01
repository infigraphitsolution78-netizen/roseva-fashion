"use client";

import { useEffect, useState, useCallback } from "react";
import { api, PageHeader, Button, Modal, Field, Input, Select, Badge, Table, Spinner, ConfirmDialog, useToast } from "@/components/admin/ui";

interface Admin { id: string; name: string; email: string; isActive: boolean; lastLoginAt: string | null; createdAt: string; role: { name: string } }
interface Role { id: string; name: string }
const EMPTY = { name: "", email: "", password: "", roleId: "" };

export default function AdminsPage() {
  const [rows, setRows] = useState<Admin[] | null>(null);
  const [roles, setRoles] = useState<Role[]>([]);
  const [modal, setModal] = useState<{ open: boolean; editing: Admin | null; form: typeof EMPTY & { isActive?: boolean } }>({ open: false, editing: null, form: EMPTY });
  const [saving, setSaving] = useState(false);
  const [delId, setDelId] = useState<string | null>(null);
  const toast = useToast();
  const set = (k: string, v: unknown) => setModal((m) => ({ ...m, form: { ...m.form, [k]: v } }));

  const load = useCallback(() => {
    api<Admin[]>("/api/admin/admins").then(setRows).catch(() => {});
    api<Role[]>("/api/admin/roles").then(setRoles).catch(() => {});
  }, []);
  useEffect(() => { load(); }, [load]);

  const openNew = () => setModal({ open: true, editing: null, form: EMPTY });
  const openEdit = (a: Admin) => setModal({ open: true, editing: a, form: { name: a.name, email: a.email, password: "", roleId: "", isActive: a.isActive } });

  const save = async () => {
    setSaving(true);
    try {
      const payload: Record<string, unknown> = { ...modal.form };
      if (!payload.password) delete payload.password;
      if (modal.editing) await api(`/api/admin/admins/${modal.editing.id}`, { method: "PUT", json: payload });
      else await api("/api/admin/admins", { json: payload });
      toast("Saved"); setModal({ open: false, editing: null, form: EMPTY }); load();
    } catch (e) { toast(e instanceof Error ? e.message : "Failed", "error"); }
    finally { setSaving(false); }
  };
  const remove = async () => {
    if (!delId) return;
    try { await api(`/api/admin/admins/${delId}`, { method: "DELETE" }); toast("Deleted"); load(); }
    catch (e) { toast(e instanceof Error ? e.message : "Failed", "error"); }
  };

  return (
    <div>
      <PageHeader title="Admin Users" subtitle="People with access to this panel" actions={<Button onClick={openNew}>+ New Admin</Button>} />
      {!rows ? <div className="flex justify-center py-16"><Spinner /></div> : (
        <Table head={["Name", "Email", "Role", "Status", "Last Login", "Actions"]}>
          {rows.map((a) => (
            <tr key={a.id} className="hover:bg-black/[0.02]">
              <td className="px-4 py-3 font-medium text-ink">{a.name}</td>
              <td className="px-4 py-3 text-ink-soft">{a.email}</td>
              <td className="px-4 py-3"><Badge tone="rose">{a.role.name}</Badge></td>
              <td className="px-4 py-3">{a.isActive ? <Badge tone="green">Active</Badge> : <Badge tone="gray">Disabled</Badge>}</td>
              <td className="px-4 py-3 text-ink-soft">{a.lastLoginAt ? new Date(a.lastLoginAt).toLocaleString("en-IN") : "Never"}</td>
              <td className="px-4 py-3">
                <div className="flex gap-1">
                  <button onClick={() => openEdit(a)} className="rounded px-2 py-1 text-xs text-primary hover:bg-primary/5">Edit</button>
                  <button onClick={() => setDelId(a.id)} className="rounded px-2 py-1 text-xs text-red-600 hover:bg-red-50">Del</button>
                </div>
              </td>
            </tr>
          ))}
        </Table>
      )}

      <Modal open={modal.open} onClose={() => setModal({ open: false, editing: null, form: EMPTY })} title={modal.editing ? "Edit Admin" : "New Admin"}>
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name *"><Input value={modal.form.name} onChange={(e) => set("name", e.target.value)} /></Field>
            <Field label="Email *"><Input type="email" value={modal.form.email} onChange={(e) => set("email", e.target.value)} /></Field>
            <Field label={modal.editing ? "New Password (leave blank to keep)" : "Password * (8+ chars)"}><Input type="password" value={modal.form.password} onChange={(e) => set("password", e.target.value)} /></Field>
            <Field label="Role">
              <Select value={modal.form.roleId} onChange={(e) => set("roleId", e.target.value)}>
                <option value="">Select role…</option>
                {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </Select>
            </Field>
          </div>
          {modal.editing && <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-[#78364D]" checked={!!modal.form.isActive} onChange={(e) => set("isActive", e.target.checked)} /> Active</label>}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModal({ open: false, editing: null, form: EMPTY })}>Cancel</Button>
            <Button onClick={save} disabled={saving}>{saving ? "Saving…" : "Save"}</Button>
          </div>
        </div>
      </Modal>
      <ConfirmDialog open={!!delId} onClose={() => setDelId(null)} onConfirm={remove} title="Delete admin" message="This admin will lose access immediately." danger />
    </div>
  );
}
