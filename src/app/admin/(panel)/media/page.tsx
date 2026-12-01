"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { api, qs, PageHeader, Button, Input, Spinner, useToast } from "@/components/admin/ui";
import { Upload, Loader2, Trash2 } from "lucide-react";

interface Asset { id: string; url: string; name: string | null; type: string; folder: string | null; size: number | null; alt: string | null; createdAt: string }

export default function MediaPage() {
  const [items, setItems] = useState<Asset[] | null>(null);
  const [q, setQ] = useState("");
  const [folder, setFolder] = useState("");
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const toast = useToast();

  const load = useCallback(() => {
    api<Asset[]>(`/api/admin/media${qs({ q, folder })}`).then(setItems).catch(() => {});
  }, [q, folder]);
  useEffect(() => { const t = setTimeout(load, 300); return () => clearTimeout(t); }, [load]);

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        const form = new FormData();
        form.set("file", file);
        form.set("folder", folder || "general");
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
      <PageHeader title="Media Library" subtitle="Images and videos used across the site" actions={
        <Button onClick={() => inputRef.current?.click()} disabled={uploading}>
          {uploading ? <Loader2 size={15} className="animate-spin" /> : <Upload size={15} />} Upload
        </Button>
      } />
      <input ref={inputRef} type="file" accept="image/*,video/*" multiple className="hidden" onChange={(e) => upload(e.target.files)} />
      <div className="mb-4 flex flex-wrap gap-2">
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search files…" className="w-64" />
        <Input value={folder} onChange={(e) => setFolder(e.target.value)} placeholder="Folder (e.g. products, banners)" className="w-56" />
      </div>
      {!items ? <div className="flex justify-center py-16"><Spinner /></div> : items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-black/10 py-16 text-center text-sm text-ink-soft">No media yet — upload your first file.</div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {items.map((a) => (
            <div key={a.id} className="group relative overflow-hidden rounded-lg border border-black/5 bg-white">
              <div className="aspect-square bg-black/[0.03]">
                {a.type === "video" ? (
                  <video src={a.url} className="h-full w-full object-cover" muted />
                ) : (
                  <img src={a.url} alt={a.alt ?? a.name ?? ""} className="h-full w-full object-cover" loading="lazy" />
                )}
              </div>
              <div className="p-2">
                <p className="truncate text-[11px] text-ink" title={a.name ?? a.url}>{a.name ?? a.url.split("/").pop()}</p>
                <p className="text-[10px] text-ink-soft">{a.folder ?? "general"} · {a.size ? `${Math.round(a.size / 1024)}KB` : ""}</p>
              </div>
              <button onClick={() => remove(a.id)}
                className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-red-600 opacity-0 shadow transition group-hover:opacity-100" title="Delete">
                <Trash2 size={13} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
