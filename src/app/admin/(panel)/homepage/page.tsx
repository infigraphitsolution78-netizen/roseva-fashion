"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, PageHeader, Button, Spinner, useToast } from "@/components/admin/ui";
import { SectionListEditor, type SectionItem } from "@/components/admin/section-editor";

export default function HomepageBuilderPage() {
  const [sections, setSections] = useState<SectionItem[] | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const toast = useToast();

  useEffect(() => {
    api<SectionItem[]>("/api/admin/homepage").then((s) => setSections(s.map((x) => ({ ...x })))).catch(() => {});
  }, []);

  const save = async () => {
    if (!sections) return;
    setSaving(true); setSaved(false);
    try {
      await api("/api/admin/homepage", { method: "PUT", json: { sections } });
      setSaved(true); toast("Homepage saved");
    } catch (e) { toast(e instanceof Error ? e.message : "Save failed", "error"); }
    finally { setSaving(false); }
  };

  if (!sections) return <div className="flex justify-center py-20"><Spinner /></div>;

  return (
    <div className="max-w-4xl">
      <PageHeader title="Homepage Builder" subtitle="Reorder, edit and toggle homepage sections"
        actions={<div className="flex gap-2">
          <Link href="/?preview=1" target="_blank"><Button variant="outline">Preview</Button></Link>
          <Button onClick={save} disabled={saving}>{saving ? "Saving…" : "Save Homepage"}</Button>
        </div>} />
      {saved && <p className="mb-3 text-sm text-green-700">Saved — changes are live on the homepage.</p>}
      <SectionListEditor sections={sections} onChange={setSections} />
    </div>
  );
}
