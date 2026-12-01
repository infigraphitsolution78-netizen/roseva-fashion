"use client";

import { useEffect, useState, useCallback } from "react";
import { api, PageHeader, Button, Modal, Field, Input, Select, Checkbox, Badge, Table, Spinner, ConfirmDialog, useToast } from "@/components/admin/ui";
import { ImageField } from "@/components/admin/image-field";

interface Banner { id: string; title: string | null; subtitle: string | null; image: string | null; mobileImage: string | null; link: string | null; linkText: string | null; position: string; sortOrder: number; isActive: boolean }
const EMPTY = { title: "", subtitle: "", image: "", mobileImage: "", link: "", linkText: "", position: "home-hero", sortOrder: 0, isActive: true };
const POSITIONS = ["home-hero", "promotional", "ethnic", "western", "category"];

export default function BannersPage() {
  const [rows, setRows] = useState<Banner[] | null>(null);
  const [modal, setModal] = useState<{ open: boolean; editing: Banner | null }>({ open: false, editing: null });
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [delId, setDelId] = useState<string | null>(null);
  const toast = useToast();
  const set = (k: string, v: unknown) => setForm((f) => ({ ...f, [k]: v }));

  const load = useCallback(() => api<Banner[]>("/api/admin/banners").then(setRows).catch(() => {}), []);
  useEffect(() => { load(); }, [load]);

  const openNew = () => { setForm(EMPTY); setModal({ open: true, editing: null }); };
  const openEdit = (b: Banner) => {
    setForm({ title: b.title ?? "", subtitle: b.subtitle ?? "", image: b.image ?? "", mobileImage: b.mobileImage ?? "", link: b.link ?? "", linkText: b.linkText ?? "", position: b.position, sortOrder: b.sortOrder, isActive: b.isActive });
    setModal({ open: true, editing: b });
  };

  const save = async () => {
    setSaving(true);
    try {
      if (modal.editing) await api(`/api/admin/banners/${modal.editing.id}`, { method: "PUT", json: form });
      else await api("/api/admin/banners", { json: form });
      toast("Banner saved"); setModal({ open: false, editing: null }); load();
    } catch (e) { toast(e instanceof Error ? e.message : "Failed", "error"); }
    finally { setSaving(false); }
  };
  const remove = async () => {
    if (!delId) return;
    try { await api(`/api/admin/banners/${delId}`, { method: "DELETE" }); toast("Deleted"); load(); }
    catch (e) { toast(e instanceof Error ? e.message : "Failed", "error"); }
  };

  return (
    <div>
      <PageHeader title="Banners" subtitle="Hero sliders and promotional banners" actions={<Button onClick={openNew}>+ New Banner</Button>} />
      {!rows ? <div className="flex justify-center py-16"><Spinner /></div> : (
        <Table head={["Banner", "Position", "Order", "Status", "Actions"]}>
          {rows.map((b) => (
            <tr key={b.id} className="hover:bg-black/[0.02]">
              <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-20 shrink-0 overflow-hidden rounded bg-black/[0.04]">
                    {b.image && <img src={b.image} alt="" className="h-full w-full object-cover" />}
                  </div>
                  <div><p className="font-medium text-ink">{b.title ?? "Untitled"}</p><p className="text-[11px] text-ink-soft">{b.link ?? ""}</p></div>
                </div>
              </td>
              <td className="px-4 py-3"><Badge tone="gray">{b.position}</Badge></td>
              <td className="px-4 py-3">{b.sortOrder}</td>
              <td className="px-4 py-3">{b.isActive ? <Badge tone="green">Active</Badge> : <Badge tone="gray">Hidden</Badge>}</td>
              <td className="px-4 py-3">
                <div className="flex gap-1">
                  <button onClick={() => openEdit(b)} className="rounded px-2 py-1 text-xs text-primary hover:bg-primary/5">Edit</button>
                  <button onClick={() => setDelId(b.id)} className="rounded px-2 py-1 text-xs text-red-600 hover:bg-red-50">Del</button>
                </div>
              </td>
            </tr>
          ))}
        </Table>
      )}

      <Modal open={modal.open} onClose={() => setModal({ open: false, editing: null })} title={modal.editing ? "Edit Banner" : "New Banner"} wide>
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Title"><Input value={form.title} onChange={(e) => set("title", e.target.value)} /></Field>
            <Field label="Subtitle"><Input value={form.subtitle} onChange={(e) => set("subtitle", e.target.value)} /></Field>
            <Field label="Link URL"><Input value={form.link} onChange={(e) => set("link", e.target.value)} placeholder="/collection/…" /></Field>
            <Field label="Button Text"><Input value={form.linkText} onChange={(e) => set("linkText", e.target.value)} placeholder="Shop Now" /></Field>
            <Field label="Position">
              <Select value={form.position} onChange={(e) => set("position", e.target.value)}>
                {POSITIONS.map((p) => <option key={p} value={p}>{p}</option>)}
              </Select>
            </Field>
            <Field label="Sort Order"><Input type="number" value={form.sortOrder} onChange={(e) => set("sortOrder", Number(e.target.value))} /></Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <ImageField label="Desktop Image" value={form.image} onChange={(v) => set("image", v)} folder="banners" />
            <ImageField label="Mobile Image" value={form.mobileImage} onChange={(v) => set("mobileImage", v)} folder="banners" />
          </div>
          <Checkbox label="Active" checked={form.isActive} onChange={(e) => set("isActive", e.target.checked)} />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModal({ open: false, editing: null })}>Cancel</Button>
            <Button onClick={save} disabled={saving}>{saving ? "Saving…" : "Save"}</Button>
          </div>
        </div>
      </Modal>
      <ConfirmDialog open={!!delId} onClose={() => setDelId(null)} onConfirm={remove} title="Delete banner" message="This banner will be removed from the site." danger />
    </div>
  );
}
