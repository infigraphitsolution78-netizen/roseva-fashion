"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { api, PageHeader, Button, Modal, Field, Input, Textarea, Select, Checkbox, Badge, Table, Spinner, ConfirmDialog, useToast } from "@/components/admin/ui";

interface Page { id: string; title: string; slug: string; type: string; status: string; showInFooter: boolean; showInHeader: boolean; seoTitle: string | null; _count: { sections: number } }
const EMPTY = { title: "", slug: "", type: "custom", status: "draft", showInFooter: false, showInHeader: false, seoTitle: "", seoDescription: "" };

export default function PagesPage() {
  const [pages, setPages] = useState<Page[] | null>(null);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [delId, setDelId] = useState<string | null>(null);
  const toast = useToast();
  const set = (k: string, v: unknown) => setForm((f) => ({ ...f, [k]: v }));

  const load = useCallback(() => api<Page[]>("/api/admin/pages").then(setPages).catch(() => {}), []);
  useEffect(() => { load(); }, [load]);

  const save = async () => {
    if (!form.title.trim()) { toast("Title required", "error"); return; }
    setSaving(true);
    try { await api("/api/admin/pages", { json: form }); toast("Page created"); setModal(false); load(); }
    catch (e) { toast(e instanceof Error ? e.message : "Failed", "error"); }
    finally { setSaving(false); }
  };
  const remove = async () => {
    if (!delId) return;
    try { await api(`/api/admin/pages/${delId}`, { method: "DELETE" }); toast("Deleted"); load(); }
    catch (e) { toast(e instanceof Error ? e.message : "Failed", "error"); }
  };

  return (
    <div>
      <PageHeader title="Page Builder" subtitle="Custom pages and content" actions={<Button onClick={() => { setForm(EMPTY); setModal(true); }}>+ New Page</Button>} />
      {!pages ? <div className="flex justify-center py-16"><Spinner /></div> : (
        <Table head={["Page", "Type", "Sections", "Status", "Visibility", "Actions"]}>
          {pages.map((p) => (
            <tr key={p.id} className="hover:bg-black/[0.02]">
              <td className="px-4 py-3">
                <p className="font-medium text-ink">{p.title}</p>
                <p className="text-[11px] text-ink-soft">/{p.slug}</p>
              </td>
              <td className="px-4 py-3"><Badge tone={p.type === "system" ? "rose" : "gray"}>{p.type}</Badge></td>
              <td className="px-4 py-3">{p._count.sections}</td>
              <td className="px-4 py-3">{p.status === "published" ? <Badge tone="green">Published</Badge> : <Badge tone="amber">Draft</Badge>}</td>
              <td className="px-4 py-3 text-xs text-ink-soft">{[p.showInHeader && "Header", p.showInFooter && "Footer"].filter(Boolean).join(", ") || "—"}</td>
              <td className="px-4 py-3">
                <div className="flex gap-1">
                  <Link href={`/admin/pages/${p.id}`} className="rounded px-2 py-1 text-xs text-primary hover:bg-primary/5">Edit</Link>
                  <a href={`/${p.slug}`} target="_blank" className="rounded px-2 py-1 text-xs text-ink-soft hover:bg-black/5">View</a>
                  {p.type !== "system" && p.slug !== "home" && <button onClick={() => setDelId(p.id)} className="rounded px-2 py-1 text-xs text-red-600 hover:bg-red-50">Del</button>}
                </div>
              </td>
            </tr>
          ))}
        </Table>
      )}

      <Modal open={modal} onClose={() => setModal(false)} title="New Page">
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Title *"><Input value={form.title} onChange={(e) => set("title", e.target.value)} /></Field>
            <Field label="Slug (URL)"><Input value={form.slug} onChange={(e) => set("slug", e.target.value)} placeholder="auto from title" /></Field>
          </div>
          <div className="flex gap-5">
            <Checkbox label="Show in footer" checked={form.showInFooter} onChange={(e) => set("showInFooter", e.target.checked)} />
            <Checkbox label="Show in header" checked={form.showInHeader} onChange={(e) => set("showInHeader", e.target.checked)} />
          </div>
          <Field label="SEO Title"><Input value={form.seoTitle} onChange={(e) => set("seoTitle", e.target.value)} /></Field>
          <Field label="SEO Description"><Textarea rows={2} value={form.seoDescription} onChange={(e) => set("seoDescription", e.target.value)} /></Field>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModal(false)}>Cancel</Button>
            <Button onClick={save} disabled={saving}>{saving ? "Creating…" : "Create"}</Button>
          </div>
        </div>
      </Modal>
      <ConfirmDialog open={!!delId} onClose={() => setDelId(null)} onConfirm={remove} title="Delete page" message="The page and all its sections will be permanently deleted." danger />
    </div>
  );
}
