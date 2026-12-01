"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { api, PageHeader, Button, Field, Input, Textarea, Select, Checkbox, Spinner, useToast } from "@/components/admin/ui";
import { SectionListEditor, type SectionItem } from "@/components/admin/section-editor";

interface PageData {
  id: string; title: string; slug: string; type: string; status: string;
  showInFooter: boolean; showInHeader: boolean; seoTitle: string | null; seoDescription: string | null;
  sections: SectionItem[];
}

export default function PageEditor() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();
  const [page, setPage] = useState<PageData | null>(null);
  const [sections, setSections] = useState<SectionItem[]>([]);
  const [meta, setMeta] = useState({ title: "", slug: "", status: "draft", showInFooter: false, showInHeader: false, seoTitle: "", seoDescription: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api<PageData>(`/api/admin/pages/${id}`).then((p) => {
      setPage(p);
      setSections(p.sections.map((s) => ({ ...s })));
      setMeta({
        title: p.title, slug: p.slug, status: p.status,
        showInFooter: p.showInFooter, showInHeader: p.showInHeader,
        seoTitle: p.seoTitle ?? "", seoDescription: p.seoDescription ?? "",
      });
    }).catch(() => {});
  }, [id]);

  const save = async () => {
    setSaving(true);
    try {
      await api(`/api/admin/pages/${id}`, { method: "PUT", json: { ...meta, sections } });
      toast("Page saved");
    } catch (e) { toast(e instanceof Error ? e.message : "Save failed", "error"); }
    finally { setSaving(false); }
  };

  if (!page) return <div className="flex justify-center py-20"><Spinner /></div>;
  const set = (k: string, v: unknown) => setMeta((m) => ({ ...m, [k]: v }));

  return (
    <div className="max-w-4xl">
      <PageHeader title={`Edit: ${page.title}`} subtitle={`/${page.slug}`}
        actions={<div className="flex gap-2">
          <a href={`/${page.slug}`} target="_blank"><Button variant="outline">View</Button></a>
          <Button onClick={save} disabled={saving}>{saving ? "Saving…" : "Save Page"}</Button>
        </div>} />

      <div className="mb-6 grid gap-4 rounded-xl border border-black/5 bg-white p-5 sm:grid-cols-2">
        <Field label="Title"><Input value={meta.title} onChange={(e) => set("title", e.target.value)} /></Field>
        <Field label="Slug"><Input value={meta.slug} onChange={(e) => set("slug", e.target.value)} /></Field>
        <Field label="Status">
          <Select value={meta.status} onChange={(e) => set("status", e.target.value)}>
            <option value="draft">Draft</option><option value="published">Published</option>
          </Select>
        </Field>
        <div className="flex items-end gap-5 pb-1">
          <Checkbox label="Show in footer" checked={meta.showInFooter} onChange={(e) => set("showInFooter", e.target.checked)} />
          <Checkbox label="Show in header" checked={meta.showInHeader} onChange={(e) => set("showInHeader", e.target.checked)} />
        </div>
        <Field label="SEO Title"><Input value={meta.seoTitle} onChange={(e) => set("seoTitle", e.target.value)} /></Field>
        <Field label="SEO Description"><Input value={meta.seoDescription} onChange={(e) => set("seoDescription", e.target.value)} /></Field>
      </div>

      <SectionListEditor sections={sections} onChange={setSections} />
    </div>
  );
}
