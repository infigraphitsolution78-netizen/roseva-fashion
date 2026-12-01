"use client";

import { useEffect, useState, useCallback } from "react";
import { api, PageHeader, Button, Modal, Field, Input, Select, Checkbox, Badge, Table, Spinner, ConfirmDialog, useToast } from "@/components/admin/ui";
import { ImageField } from "@/components/admin/image-field";

interface Nav { id: string; label: string; url: string; location: string; parentId: string | null; image: string | null; sortOrder: number; isActive: boolean }
const EMPTY = { label: "", url: "", location: "header", parentId: "", image: "", sortOrder: 0, isActive: true };

export default function NavigationPage() {
  const [items, setItems] = useState<Nav[] | null>(null);
  const [loc, setLoc] = useState("header");
  const [modal, setModal] = useState<{ open: boolean; editing: Nav | null }>({ open: false, editing: null });
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [delId, setDelId] = useState<string | null>(null);
  const toast = useToast();
  const set = (k: string, v: unknown) => setForm((f) => ({ ...f, [k]: v }));

  const load = useCallback(() => api<Nav[]>("/api/admin/navigation").then(setItems).catch(() => {}), []);
  useEffect(() => { load(); }, [load]);

  const shown = (items ?? []).filter((i) => i.location === loc);
  const parents = shown.filter((i) => !i.parentId);
  const children = (pid: string) => shown.filter((i) => i.parentId === pid);

  const openNew = () => { setForm({ ...EMPTY, location: loc }); setModal({ open: true, editing: null }); };
  const openEdit = (n: Nav) => {
    setForm({ label: n.label, url: n.url, location: n.location, parentId: n.parentId ?? "", image: n.image ?? "", sortOrder: n.sortOrder, isActive: n.isActive });
    setModal({ open: true, editing: n });
  };

  const save = async () => {
    if (!form.label.trim() || !form.url.trim()) { toast("Label and URL required", "error"); return; }
    setSaving(true);
    try {
      const payload = { ...form, parentId: form.parentId || null };
      if (modal.editing) await api(`/api/admin/navigation/${modal.editing.id}`, { method: "PUT", json: payload });
      else await api("/api/admin/navigation", { json: payload });
      toast("Saved"); setModal({ open: false, editing: null }); load();
    } catch (e) { toast(e instanceof Error ? e.message : "Failed", "error"); }
    finally { setSaving(false); }
  };
  const remove = async () => {
    if (!delId) return;
    try { await api(`/api/admin/navigation/${delId}`, { method: "DELETE" }); toast("Deleted"); load(); }
    catch (e) { toast(e instanceof Error ? e.message : "Failed", "error"); }
  };

  const Row = ({ n, depth = 0 }: { n: Nav; depth?: number }) => (
    <>
      <tr className="hover:bg-black/[0.02]">
        <td className="px-4 py-3" style={{ paddingLeft: `${16 + depth * 24}px` }}>
          <span className="font-medium text-ink">{n.label}</span>
          {depth > 0 && <span className="ml-1 text-[10px] text-ink-soft">(child)</span>}
        </td>
        <td className="px-4 py-3 text-ink-soft">{n.url}</td>
        <td className="px-4 py-3">{n.isActive ? <Badge tone="green">Active</Badge> : <Badge tone="gray">Hidden</Badge>}</td>
        <td className="px-4 py-3">
          <div className="flex gap-1">
            {!n.parentId && <button onClick={() => { setForm({ ...EMPTY, location: n.location, parentId: n.id }); setModal({ open: true, editing: null }); }} className="rounded px-2 py-1 text-xs text-primary hover:bg-primary/5">+ Child</button>}
            <button onClick={() => openEdit(n)} className="rounded px-2 py-1 text-xs text-primary hover:bg-primary/5">Edit</button>
            <button onClick={() => setDelId(n.id)} className="rounded px-2 py-1 text-xs text-red-600 hover:bg-red-50">Del</button>
          </div>
        </td>
      </tr>
      {children(n.id).map((ch) => <Row key={ch.id} n={ch} depth={depth + 1} />)}
    </>
  );

  return (
    <div>
      <PageHeader title="Navigation" subtitle="Header, footer and mobile menus" actions={<Button onClick={openNew}>+ Add Link</Button>} />
      <div className="mb-4 flex gap-1.5">
        {["header", "footer", "mobile"].map((l) => (
          <button key={l} onClick={() => setLoc(l)}
            className={`rounded-full px-4 py-1.5 text-xs font-medium capitalize transition ${loc === l ? "bg-[#78364D] text-white" : "border border-black/15 text-ink hover:border-[#78364D]"}`}>{l}</button>
        ))}
      </div>
      {!items ? <div className="flex justify-center py-16"><Spinner /></div> : (
        <Table head={["Label", "URL", "Status", "Actions"]}>
          {parents.map((n) => <Row key={n.id} n={n} />)}
        </Table>
      )}

      <Modal open={modal.open} onClose={() => setModal({ open: false, editing: null })} title={modal.editing ? "Edit Link" : "Add Link"}>
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Label *"><Input value={form.label} onChange={(e) => set("label", e.target.value)} /></Field>
            <Field label="URL *"><Input value={form.url} onChange={(e) => set("url", e.target.value)} placeholder="/shop or https://…" /></Field>
            <Field label="Location">
              <Select value={form.location} onChange={(e) => set("location", e.target.value)}>
                <option value="header">Header</option><option value="footer">Footer</option><option value="mobile">Mobile</option>
              </Select>
            </Field>
            <Field label="Parent (for mega menu / dropdown)">
              <Select value={form.parentId} onChange={(e) => set("parentId", e.target.value)}>
                <option value="">— Top level —</option>
                {parents.filter((p) => p.id !== modal.editing?.id).map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
              </Select>
            </Field>
            <Field label="Sort Order"><Input type="number" value={form.sortOrder} onChange={(e) => set("sortOrder", Number(e.target.value))} /></Field>
          </div>
          <ImageField label="Menu Image (optional)" value={form.image} onChange={(v) => set("image", v)} folder="navigation" />
          <Checkbox label="Active" checked={form.isActive} onChange={(e) => set("isActive", e.target.checked)} />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModal({ open: false, editing: null })}>Cancel</Button>
            <Button onClick={save} disabled={saving}>{saving ? "Saving…" : "Save"}</Button>
          </div>
        </div>
      </Modal>
      <ConfirmDialog open={!!delId} onClose={() => setDelId(null)} onConfirm={remove} title="Delete link" message="Child links will also be removed." danger />
    </div>
  );
}
