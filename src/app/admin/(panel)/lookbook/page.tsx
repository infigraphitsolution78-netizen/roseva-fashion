"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { api, PageHeader, Button, Input, Spinner, useToast } from "@/components/admin/ui";
import { Upload, Loader2, Trash2 } from "lucide-react";

interface Asset { id: string; url: string; name: string | null; type: string }

export default function LookbookPage() {
  const [items, setItems] = useState<Asset[] | null>(null);
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const toast = useToast();

  const load = useCallback(() => {
    api<Asset[]>("/api/admin/media?folder=lookbook").then(setItems).catch(() => {});
  }, []);
  useEffect(() => { load(); }, [load]);

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        const form = new FormData();
        form.set("file", file); form.set("folder", "lookbook");
        await api("/api/admin/media", { form });
      }
      toast("Uploaded"); load();
    } catch (e) { toast(e instanceof Error ? e.message : "Upload failed", "error"); }
    finally { setUploading(false); if (inputRef.current) inputRef.current.value = ""; }
  };
  const remove = async (id: string) => {
    try { await api(`/api/admin/media/${id}`, { method: "DELETE" }); toast("Deleted"); load(); }
    catch (e) { toast(e instanceof Error ? e.message : "Failed", "error"); }
  };

  return (
    <div>
      <PageHeader title="Lookbook" subtitle="Editorial imagery shown on the Lookbook page and homepage section" actions={
        <Button onClick={() => inputRef.current?.click()} disabled={uploading}>
          {uploading ? <Loader2 size={15} className="animate-spin" /> : <Upload size={15} />} Upload Images
        </Button>
      } />
      <input ref={inputRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => upload(e.target.files)} />
      {!items ? <div className="flex justify-center py-16"><Spinner /></div> : items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-black/10 py-16 text-center text-sm text-ink-soft">No lookbook images yet.</div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {items.map((a) => (
            <div key={a.id} className="group relative overflow-hidden rounded-lg border border-black/5">
              <div className="aspect-[3/4] bg-black/[0.03]"><img src={a.url} alt={a.name ?? ""} className="h-full w-full object-cover" loading="lazy" /></div>
              <button onClick={() => remove(a.id)} className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-red-600 opacity-0 shadow transition group-hover:opacity-100"><Trash2 size={13} /></button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
