"use client";

import { useEffect, useState, useCallback } from "react";
import { api, PageHeader, Button, Modal, Field, Input, Textarea, Select, Checkbox, Badge, Table, Spinner, ConfirmDialog, useToast } from "@/components/admin/ui";
import { ImageField } from "@/components/admin/image-field";

interface Col { id: string; name: string; slug: string; description: string | null; image: string | null; type: string; rule: unknown; isActive: boolean; sortOrder: number; _count: { products: number } }
const EMPTY = { name: "", slug: "", description: "", image: "", type: "manual", rule: "", isActive: true, sortOrder: 0 };

export default function CollectionsPage() {
  const [cols, setCols] = useState<Col[] | null>(null);
  const [modal, setModal] = useState<{ open: boolean; editing: Col | null }>({ open: false, editing: null });
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [delId, setDelId] = useState<string | null>(null);
  const toast = useToast();
  const set = (k: string, v: unknown) => setForm((f) => ({ ...f, [k]: v }));

  const load = useCallback(() => api<Col[]>("/api/admin/collections").then(setCols).catch(() => {}), []);
  useEffect(() => { load(); }, [load]);

  const openNew = () => { setForm(EMPTY); setModal({ open: true, editing: null }); };
  const openEdit = (c: Col) => {
    setForm({ name: c.name, slug: c.slug, description: c.description ?? "", image: c.image ?? "", type: c.type, rule: c.rule ? JSON.stringify(c.rule) : "", isActive: c.isActive, sortOrder: c.sortOrder });
    setModal({ open: true, editing: c });
  };

  const save = async () => {
    if (!form.name.trim()) { toast("Name required", "error"); return; }
    setSaving(true);
    try {
      let rule: unknown = undefined;
      if (form.type === "rule" && form.rule) { try { rule = JSON.parse(String(form.rule)); } catch { toast("Invalid rule JSON", "error"); setSaving(false); return; } }
      const payload = { ...form, rule };
      if (modal.editing) await api(`/api/admin/collections/${modal.editing.id}`, { method: "PUT", json: payload });
      else await api("/api/admin/collections", { json: payload });
      toast("Collection saved"); setModal({ open: false, editing: null }); load();
    } catch (e) { toast(e instanceof Error ? e.message : "Failed", "error"); }
    finally { setSaving(false); }
  };

  const remove = async () => {
    if (!delId) return;
    try { await api(`/api/admin/collections/${delId}`, { method: "DELETE" }); toast("Deleted"); load(); }
    catch (e) { toast(e instanceof Error ? e.message : "Failed", "error"); }
  };

  return (
    <div>
      <PageHeader title="Collections" subtitle="Curated product groups" actions={<Button onClick={openNew}>+ New Collection</Button>} />
      {!cols ? <div className="flex justify-center py-16"><Spinner /></div> : (
        <Table head={["Collection", "Type", "Products", "Status", "Actions"]}>
          {cols.map((c) => (
            <tr key={c.id} className="hover:bg-black/[0.02]">
              <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 shrink-0 overflow-hidden rounded bg-black/[0.04]">
                    {c.image && <img src={c.image} alt="" className="h-full w-full object-cover" />}
                  </div>
                  <div><p className="font-medium text-ink">{c.name}</p><p className="text-[11px] text-ink-soft">/{c.slug}</p></div>
                </div>
              </td>
              <td className="px-4 py-3"><Badge tone={c.type === "rule" ? "amber" : "gray"}>{c.type}</Badge></td>
              <td className="px-4 py-3">{c._count.products}</td>
              <td className="px-4 py-3">{c.isActive ? <Badge tone="green">Active</Badge> : <Badge tone="gray">Hidden</Badge>}</td>
              <td className="px-4 py-3">
                <div className="flex gap-1">
                  <button onClick={() => openEdit(c)} className="rounded px-2 py-1 text-xs text-primary hover:bg-primary/5">Edit</button>
                  <button onClick={() => setDelId(c.id)} className="rounded px-2 py-1 text-xs text-red-600 hover:bg-red-50">Del</button>
                </div>
              </td>
            </tr>
          ))}
        </Table>
      )}

      <Modal open={modal.open} onClose={() => setModal({ open: false, editing: null })} title={modal.editing ? "Edit Collection" : "New Collection"}>
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name *"><Input value={form.name} onChange={(e) => set("name", e.target.value)} /></Field>
            <Field label="Slug"><Input value={form.slug} onChange={(e) => set("slug", e.target.value)} /></Field>
          </div>
          <Field label="Type">
            <Select value={form.type} onChange={(e) => set("type", e.target.value)}>
              <option value="manual">Manual</option><option value="rule">Rule-based</option>
            </Select>
          </Field>
          {form.type === "rule" && (
            <Field label={'Rule (JSON, e.g. {"tag":"cotton","priceMax":499})'}>
              <Input value={form.rule} onChange={(e) => set("rule", e.target.value)} placeholder='{"tag":"...","priceMax":499}' />
            </Field>
          )}
          <Field label="Description"><Textarea rows={2} value={form.description} onChange={(e) => set("description", e.target.value)} /></Field>
          <ImageField label="Collection Image" value={form.image} onChange={(v) => set("image", v)} folder="collections" />
          <div className="flex items-center gap-5">
            <Checkbox label="Active" checked={form.isActive} onChange={(e) => set("isActive", e.target.checked)} />
            <Field label="Sort Order"><Input type="number" value={form.sortOrder} onChange={(e) => set("sortOrder", Number(e.target.value))} className="w-24" /></Field>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModal({ open: false, editing: null })}>Cancel</Button>
            <Button onClick={save} disabled={saving}>{saving ? "Saving…" : "Save"}</Button>
          </div>
        </div>
      </Modal>
      <ConfirmDialog open={!!delId} onClose={() => setDelId(null)} onConfirm={remove} title="Delete collection" message="Products in this collection will be unlinked." danger />
    </div>
  );
}
