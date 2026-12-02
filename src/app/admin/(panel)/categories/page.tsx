"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { api, PageHeader, Button, Modal, Field, Input, Textarea, Select, Checkbox, Badge, Table, Spinner, ConfirmDialog, useToast } from "@/components/admin/ui";
import { ImageField } from "@/components/admin/image-field";

interface Cat {
  id: string; name: string; slug: string; description: string | null; image: string | null; mobileImage: string | null;
  bannerImage: string | null; parentId: string | null; sortOrder: number; isActive: boolean; isFeatured: boolean;
  seoTitle: string | null; seoDescription: string | null; children: Cat[]; _count?: { products: number };
}

const EMPTY = { name: "", slug: "", description: "", image: "", mobileImage: "", bannerImage: "", parentId: "", sortOrder: 0, isActive: true, isFeatured: false, seoTitle: "", seoDescription: "" };

export default function CategoriesPage() {
  const [cats, setCats] = useState<Cat[] | null>(null);
  const [modal, setModal] = useState<{ open: boolean; editing: Cat | null }>({ open: false, editing: null });
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [delId, setDelId] = useState<string | null>(null);
  const toast = useToast();

  const load = useCallback(() => api<Cat[]>("/api/admin/categories").then(setCats).catch(() => {}), []);
  useEffect(() => { load(); }, [load]);

  const openNew = (parentId = "") => { setForm({ ...EMPTY, parentId }); setModal({ open: true, editing: null }); };
  const openEdit = (c: Cat) => {
    setForm({
      name: c.name, slug: c.slug, description: c.description ?? "", image: c.image ?? "", mobileImage: c.mobileImage ?? "",
      bannerImage: c.bannerImage ?? "", parentId: c.parentId ?? "", sortOrder: c.sortOrder, isActive: c.isActive,
      isFeatured: c.isFeatured, seoTitle: c.seoTitle ?? "", seoDescription: c.seoDescription ?? "",
    });
    setModal({ open: true, editing: c });
  };

  const save = async () => {
    if (!form.name.trim()) { toast("Name required", "error"); return; }
    setSaving(true);
    try {
      const payload = { ...form, parentId: form.parentId || null };
      if (modal.editing) await api(`/api/admin/categories/${modal.editing.id}`, { method: "PUT", json: payload });
      else await api("/api/admin/categories", { json: payload });
      toast("Category saved"); setModal({ open: false, editing: null }); load();
    } catch (e) { toast(e instanceof Error ? e.message : "Failed", "error"); }
    finally { setSaving(false); }
  };

  const remove = async () => {
    if (!delId) return;
    try { await api(`/api/admin/categories/${delId}`, { method: "DELETE" }); toast("Deleted"); load(); }
    catch (e) { toast(e instanceof Error ? e.message : "Failed", "error"); }
  };

  const parents = cats?.filter((c) => !c.parentId) ?? [];
  const set = (k: string, v: unknown) => setForm((f) => ({ ...f, [k]: v }));

  const Row = ({ c, depth = 0 }: { c: Cat; depth?: number }) => (
    <>
      <tr className="hover:bg-black/[0.02]">
        <td className="px-4 py-3" style={{ paddingLeft: `${16 + depth * 24}px` }}>
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 shrink-0 overflow-hidden rounded bg-black/[0.04]">
              {c.image && <img src={c.image} alt="" className="h-full w-full object-cover" />}
            </div>
            <div>
              <p className="font-medium text-ink">{c.name}{depth > 0 && <span className="ml-1 text-[10px] text-ink-soft">(sub)</span>}</p>
              <p className="text-[11px] text-ink-soft">/{c.slug}</p>
            </div>
          </div>
        </td>
        <td className="px-4 py-3 text-ink-soft">{c._count?.products ?? 0}</td>
        <td className="px-4 py-3">
          <div className="flex gap-1">
            {c.isActive ? <Badge tone="green">Active</Badge> : <Badge tone="gray">Hidden</Badge>}
            {c.isFeatured && <Badge tone="rose">Featured</Badge>}
          </div>
        </td>
        <td className="px-4 py-3">
          <div className="flex gap-1">
            <Link href={`/admin/products/category/${c.slug}`} className="rounded px-2 py-1 text-xs text-[#78364D] hover:bg-primary/5">Products</Link>
            {!c.parentId && <button onClick={() => openNew(c.id)} className="rounded px-2 py-1 text-xs text-primary hover:bg-primary/5">+ Sub</button>}
            <button onClick={() => openEdit(c)} className="rounded px-2 py-1 text-xs text-primary hover:bg-primary/5">Edit</button>
            <button onClick={() => setDelId(c.id)} className="rounded px-2 py-1 text-xs text-red-600 hover:bg-red-50">Del</button>
          </div>
        </td>
      </tr>
      {c.children?.map((ch) => <Row key={ch.id} c={ch} depth={depth + 1} />)}
    </>
  );

  return (
    <div>
      <PageHeader title="Categories" subtitle="Categories & subcategories" actions={<Button onClick={() => openNew()}>+ New Category</Button>} />
      {!cats ? <div className="flex justify-center py-16"><Spinner /></div> : (
        <Table head={["Category", "Products", "Status", "Actions"]}>
          {parents.map((c) => <Row key={c.id} c={c} />)}
        </Table>
      )}

      <Modal open={modal.open} onClose={() => setModal({ open: false, editing: null })} title={modal.editing ? "Edit Category" : "New Category"} wide>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name *"><Input value={form.name} onChange={(e) => set("name", e.target.value)} /></Field>
          <Field label="Slug"><Input value={form.slug} onChange={(e) => set("slug", e.target.value)} placeholder="auto from name" /></Field>
          <Field label="Parent Category">
            <Select value={form.parentId} onChange={(e) => set("parentId", e.target.value)}>
              <option value="">— Top level —</option>
              {parents.filter((p) => p.id !== modal.editing?.id).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </Select>
          </Field>
          <Field label="Sort Order"><Input type="number" value={form.sortOrder} onChange={(e) => set("sortOrder", Number(e.target.value))} /></Field>
        </div>
        <div className="mt-4">
          <Field label="Description"><Textarea rows={2} value={form.description} onChange={(e) => set("description", e.target.value)} /></Field>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <ImageField label="Image" value={form.image} onChange={(v) => set("image", v)} folder="categories" />
          <ImageField label="Mobile Image" value={form.mobileImage} onChange={(v) => set("mobileImage", v)} folder="categories" />
          <ImageField label="Banner Image" value={form.bannerImage} onChange={(v) => set("bannerImage", v)} folder="categories" />
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="SEO Title"><Input value={form.seoTitle} onChange={(e) => set("seoTitle", e.target.value)} /></Field>
          <Field label="SEO Description"><Input value={form.seoDescription} onChange={(e) => set("seoDescription", e.target.value)} /></Field>
        </div>
        <div className="mt-4 flex gap-5">
          <Checkbox label="Active" checked={form.isActive} onChange={(e) => set("isActive", e.target.checked)} />
          <Checkbox label="Featured" checked={form.isFeatured} onChange={(e) => set("isFeatured", e.target.checked)} />
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setModal({ open: false, editing: null })}>Cancel</Button>
          <Button onClick={save} disabled={saving}>{saving ? "Saving…" : "Save"}</Button>
        </div>
      </Modal>
      <ConfirmDialog open={!!delId} onClose={() => setDelId(null)} onConfirm={remove} title="Delete category" message="Subcategories will also be removed. Products must be reassigned first." danger />
    </div>
  );
}
