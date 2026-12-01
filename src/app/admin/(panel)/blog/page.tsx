"use client";

import { useEffect, useState, useCallback } from "react";
import { api, PageHeader, Button, Modal, Field, Input, Textarea, Select, Badge, Table, Spinner, ConfirmDialog, useToast } from "@/components/admin/ui";
import { ImageField } from "@/components/admin/image-field";

interface Post { id: string; title: string; slug: string; status: string; author: string | null; publishedAt: string | null; image: string | null; excerpt: string | null }
const EMPTY = { title: "", slug: "", excerpt: "", content: "", image: "", author: "ROSÉVA Editorial", status: "draft", seoTitle: "", seoDescription: "" };

export default function BlogPage() {
  const [rows, setRows] = useState<Post[] | null>(null);
  const [modal, setModal] = useState<{ open: boolean; editing: Post | null; form: typeof EMPTY }>({ open: false, editing: null, form: EMPTY });
  const [saving, setSaving] = useState(false);
  const [delId, setDelId] = useState<string | null>(null);
  const toast = useToast();
  const set = (k: string, v: unknown) => setModal((m) => ({ ...m, form: { ...m.form, [k]: v } }));

  const load = useCallback(() => api<Post[]>("/api/admin/blog").then(setRows).catch(() => {}), []);
  useEffect(() => { load(); }, [load]);

  const openNew = () => setModal({ open: true, editing: null, form: EMPTY });
  const openEdit = async (p: Post) => {
    const full = await api<Post & { content: string; seoTitle: string | null; seoDescription: string | null }>(`/api/admin/blog/${p.id}`).catch(() => null);
    setModal({ open: true, editing: p, form: {
      title: p.title, slug: p.slug, excerpt: p.excerpt ?? "", content: full?.content ?? "",
      image: p.image ?? "", author: p.author ?? "ROSÉVA Editorial", status: p.status,
      seoTitle: (full as { seoTitle?: string })?.seoTitle ?? "", seoDescription: (full as { seoDescription?: string })?.seoDescription ?? "",
    }});
  };

  const save = async () => {
    if (!modal.form.title.trim()) { toast("Title required", "error"); return; }
    setSaving(true);
    try {
      if (modal.editing) await api(`/api/admin/blog/${modal.editing.id}`, { method: "PUT", json: modal.form });
      else await api("/api/admin/blog", { json: modal.form });
      toast("Post saved"); setModal({ open: false, editing: null, form: EMPTY }); load();
    } catch (e) { toast(e instanceof Error ? e.message : "Failed", "error"); }
    finally { setSaving(false); }
  };
  const remove = async () => {
    if (!delId) return;
    try { await api(`/api/admin/blog/${delId}`, { method: "DELETE" }); toast("Deleted"); load(); }
    catch (e) { toast(e instanceof Error ? e.message : "Failed", "error"); }
  };

  return (
    <div>
      <PageHeader title="Blog" subtitle="Journal posts" actions={<Button onClick={openNew}>+ New Post</Button>} />
      {!rows ? <div className="flex justify-center py-16"><Spinner /></div> : (
        <Table head={["Post", "Status", "Published", "Actions"]}>
          {rows.map((p) => (
            <tr key={p.id} className="hover:bg-black/[0.02]">
              <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-16 shrink-0 overflow-hidden rounded bg-black/[0.04]">
                    {p.image && <img src={p.image} alt="" className="h-full w-full object-cover" />}
                  </div>
                  <div><p className="font-medium text-ink">{p.title}</p><p className="text-[11px] text-ink-soft">/{p.slug}</p></div>
                </div>
              </td>
              <td className="px-4 py-3">{p.status === "published" ? <Badge tone="green">Published</Badge> : <Badge tone="amber">Draft</Badge>}</td>
              <td className="px-4 py-3 text-ink-soft">{p.publishedAt ? new Date(p.publishedAt).toLocaleDateString("en-IN") : "—"}</td>
              <td className="px-4 py-3">
                <div className="flex gap-1">
                  <button onClick={() => openEdit(p)} className="rounded px-2 py-1 text-xs text-primary hover:bg-primary/5">Edit</button>
                  <button onClick={() => setDelId(p.id)} className="rounded px-2 py-1 text-xs text-red-600 hover:bg-red-50">Del</button>
                </div>
              </td>
            </tr>
          ))}
        </Table>
      )}

      <Modal open={modal.open} onClose={() => setModal({ open: false, editing: null, form: EMPTY })} title={modal.editing ? "Edit Post" : "New Post"} wide>
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Title *"><Input value={modal.form.title} onChange={(e) => set("title", e.target.value)} /></Field>
            <Field label="Slug"><Input value={modal.form.slug} onChange={(e) => set("slug", e.target.value)} /></Field>
            <Field label="Author"><Input value={modal.form.author} onChange={(e) => set("author", e.target.value)} /></Field>
            <Field label="Status">
              <Select value={modal.form.status} onChange={(e) => set("status", e.target.value)}>
                <option value="draft">Draft</option><option value="published">Published</option>
              </Select>
            </Field>
          </div>
          <Field label="Excerpt"><Textarea rows={2} value={modal.form.excerpt} onChange={(e) => set("excerpt", e.target.value)} /></Field>
          <Field label="Content (HTML)"><Textarea rows={10} value={modal.form.content} onChange={(e) => set("content", e.target.value)} /></Field>
          <ImageField label="Featured Image" value={modal.form.image} onChange={(v) => set("image", v)} folder="blog" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="SEO Title"><Input value={modal.form.seoTitle} onChange={(e) => set("seoTitle", e.target.value)} /></Field>
            <Field label="SEO Description"><Input value={modal.form.seoDescription} onChange={(e) => set("seoDescription", e.target.value)} /></Field>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModal({ open: false, editing: null, form: EMPTY })}>Cancel</Button>
            <Button onClick={save} disabled={saving}>{saving ? "Saving…" : "Save"}</Button>
          </div>
        </div>
      </Modal>
      <ConfirmDialog open={!!delId} onClose={() => setDelId(null)} onConfirm={remove} title="Delete post" message="This blog post will be permanently deleted." danger />
    </div>
  );
}
