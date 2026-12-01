"use client";

import { useEffect, useState, useCallback } from "react";
import { api, PageHeader, Button, Modal, Field, Input, Textarea, Checkbox, Badge, Table, Spinner, ConfirmDialog, useToast } from "@/components/admin/ui";

interface Guide { id: string; name: string; category: string | null; rows: { size: string; [k: string]: string }[]; isDefault: boolean; isActive: boolean }
const EMPTY = { name: "", category: "", rowsJson: '[{"size":"XS","Bust":"32","Waist":"26","Hip":"36"},{"size":"S","Bust":"34","Waist":"28","Hip":"38"},{"size":"M","Bust":"36","Waist":"30","Hip":"40"},{"size":"L","Bust":"38","Waist":"32","Hip":"42"},{"size":"XL","Bust":"40","Waist":"34","Hip":"44"}]', isDefault: false, isActive: true };

export default function SizeGuidesPage() {
  const [rows, setRows] = useState<Guide[] | null>(null);
  const [modal, setModal] = useState<{ open: boolean; editing: Guide | null; form: typeof EMPTY }>({ open: false, editing: null, form: EMPTY });
  const [saving, setSaving] = useState(false);
  const [delId, setDelId] = useState<string | null>(null);
  const toast = useToast();
  const set = (k: string, v: unknown) => setModal((m) => ({ ...m, form: { ...m.form, [k]: v } }));

  const load = useCallback(() => api<Guide[]>("/api/admin/sizeguides").then(setRows).catch(() => {}), []);
  useEffect(() => { load(); }, [load]);

  const openNew = () => setModal({ open: true, editing: null, form: EMPTY });
  const openEdit = (g: Guide) => setModal({ open: true, editing: g, form: { name: g.name, category: g.category ?? "", rowsJson: JSON.stringify(g.rows, null, 2), isDefault: g.isDefault, isActive: g.isActive } });

  const save = async () => {
    if (!modal.form.name.trim()) { toast("Name required", "error"); return; }
    let rows: unknown[] = [];
    try { rows = JSON.parse(modal.form.rowsJson); if (!Array.isArray(rows)) throw new Error(); }
    catch { toast("Rows must be a valid JSON array", "error"); return; }
    setSaving(true);
    try {
      const payload = { name: modal.form.name, category: modal.form.category || null, rows, isDefault: modal.form.isDefault, isActive: modal.form.isActive };
      if (modal.editing) await api(`/api/admin/sizeguides/${modal.editing.id}`, { method: "PUT", json: payload });
      else await api("/api/admin/sizeguides", { json: payload });
      toast("Saved"); setModal({ open: false, editing: null, form: EMPTY }); load();
    } catch (e) { toast(e instanceof Error ? e.message : "Failed", "error"); }
    finally { setSaving(false); }
  };
  const remove = async () => {
    if (!delId) return;
    try { await api(`/api/admin/sizeguides/${delId}`, { method: "DELETE" }); toast("Deleted"); load(); }
    catch (e) { toast(e instanceof Error ? e.message : "Failed", "error"); }
  };

  return (
    <div>
      <PageHeader title="Size Guides" subtitle="Measurement charts shown to customers" actions={<Button onClick={openNew}>+ New Guide</Button>} />
      {!rows ? <div className="flex justify-center py-16"><Spinner /></div> : (
        <Table head={["Guide", "Category", "Rows", "Status", "Actions"]}>
          {rows.map((g) => (
            <tr key={g.id} className="hover:bg-black/[0.02]">
              <td className="px-4 py-3 font-medium text-ink">{g.name}{g.isDefault && <Badge tone="rose">Default</Badge>}</td>
              <td className="px-4 py-3 text-ink-soft">{g.category ?? "All"}</td>
              <td className="px-4 py-3">{Array.isArray(g.rows) ? g.rows.length : 0}</td>
              <td className="px-4 py-3">{g.isActive ? <Badge tone="green">Active</Badge> : <Badge tone="gray">Off</Badge>}</td>
              <td className="px-4 py-3">
                <div className="flex gap-1">
                  <button onClick={() => openEdit(g)} className="rounded px-2 py-1 text-xs text-primary hover:bg-primary/5">Edit</button>
                  <button onClick={() => setDelId(g.id)} className="rounded px-2 py-1 text-xs text-red-600 hover:bg-red-50">Del</button>
                </div>
              </td>
            </tr>
          ))}
        </Table>
      )}

      <Modal open={modal.open} onClose={() => setModal({ open: false, editing: null, form: EMPTY })} title={modal.editing ? "Edit Size Guide" : "New Size Guide"} wide>
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name *"><Input value={modal.form.name} onChange={(e) => set("name", e.target.value)} placeholder="Women's Tops" /></Field>
            <Field label="Category (optional)"><Input value={modal.form.category} onChange={(e) => set("category", e.target.value)} placeholder="Tops, Kurtis…" /></Field>
          </div>
          <Field label="Rows (JSON array of objects, first key = size)">
            <Textarea rows={10} value={modal.form.rowsJson} onChange={(e) => set("rowsJson", e.target.value)} className="font-mono text-xs" />
          </Field>
          <div className="flex gap-5">
            <Checkbox label="Default guide" checked={modal.form.isDefault} onChange={(e) => set("isDefault", e.target.checked)} />
            <Checkbox label="Active" checked={modal.form.isActive} onChange={(e) => set("isActive", e.target.checked)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModal({ open: false, editing: null, form: EMPTY })}>Cancel</Button>
            <Button onClick={save} disabled={saving}>{saving ? "Saving…" : "Save"}</Button>
          </div>
        </div>
      </Modal>
      <ConfirmDialog open={!!delId} onClose={() => setDelId(null)} onConfirm={remove} title="Delete guide" message="This size guide will be removed." danger />
    </div>
  );
}
