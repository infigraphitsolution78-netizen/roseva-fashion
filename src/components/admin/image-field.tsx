"use client";

import { useRef, useState } from "react";
import { Upload, Loader2, X, RotateCcw, ImagePlus } from "lucide-react";
import { api } from "./ui";

const MAX_SIZE = 8 * 1024 * 1024;
const ACCEPT = "image/jpeg,image/png,image/webp,image/avif,image/gif,video/mp4";

interface UploadState {
  file: File;
  preview: string;
  progress: number; // 0-100, -1 = error
  error?: string;
  url?: string;
}

export function ImageField({ value, onChange, folder = "general", label }: {
  value: string; onChange: (url: string) => void; folder?: string; label?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [pending, setPending] = useState<UploadState | null>(null);

  const upload = async (file: File) => {
    if (file.size > MAX_SIZE) { setErr("File too large (max 8MB)"); return; }
    if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) { setErr("Only image/video files allowed"); return; }
    setBusy(true); setErr(null);
    setPending({ file, preview: URL.createObjectURL(file), progress: 15 });
    try {
      // Simulated progress while the request runs
      const tick = setInterval(() => setPending((p) => p && p.progress < 85 ? { ...p, progress: p.progress + 10 } : p), 180);
      const form = new FormData();
      form.set("file", file);
      form.set("folder", folder);
      const res = await api<{ url: string }>("/api/admin/media", { form });
      clearInterval(tick);
      setPending((p) => p && { ...p, progress: 100, url: res.url });
      onChange(res.url);
    } catch (e) {
      setPending((p) => p && { ...p, progress: -1, error: e instanceof Error ? e.message : "Upload failed" });
      setErr(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files?.[0];
    if (f) upload(f);
  };

  const reset = () => { setPending(null); setErr(null); };

  return (
    <div>
      {label && <span className="mb-1 block text-xs font-medium text-ink-soft">{label}</span>}
      <div className="flex items-start gap-3">
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          className={`relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border-2 border-dashed transition ${
            dragOver ? "border-[#78364D] bg-[#78364D]/5" : "border-black/15 bg-black/[0.02]"
          }`}
        >
          {pending?.preview && pending.progress !== 100 ? (
            <>
              <img src={pending.preview} alt="" className="h-full w-full object-cover opacity-70" />
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/30">
                {pending.progress === -1 ? <X size={16} className="text-red-400" /> : <Loader2 size={16} className="animate-spin text-white" />}
                {pending.progress > 0 && pending.progress < 100 && (
                  <span className="mt-0.5 text-[9px] font-medium text-white">{pending.progress}%</span>
                )}
              </div>
            </>
          ) : value ? (
            <img src={value} alt="" className="h-full w-full object-cover" />
          ) : (
            <ImagePlus size={18} className="text-ink-soft/50" />
          )}
        </div>
        <div className="flex-1 space-y-2">
          <input value={value} onChange={(e) => onChange(e.target.value)} placeholder="/demo/... or https://..."
            className="h-9 w-full rounded-md border border-black/10 px-3 text-xs outline-none focus:border-[#78364D]" />
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={busy} onClick={() => inputRef.current?.click()}
              className="flex h-8 items-center gap-1.5 rounded-md border border-black/15 px-3 text-xs hover:border-[#78364D] disabled:opacity-50">
              {busy ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />} Upload
            </button>
            {pending?.progress === -1 && (
              <button type="button" onClick={() => pending && upload(pending.file)}
                className="flex h-8 items-center gap-1 rounded-md border border-red-200 px-2.5 text-xs text-red-600 hover:bg-red-50">
                <RotateCcw size={11} /> Retry
              </button>
            )}
            {(pending || value) && (
              <button type="button" onClick={() => { reset(); onChange(""); }} className="h-8 rounded-md px-2 text-xs text-red-600 hover:bg-red-50">Clear</button>
            )}
          </div>
          <p className="text-[10px] text-ink-soft/70">Drag &amp; drop an image here, or browse — JPEG, PNG, WebP, AVIF (max 8MB)</p>
          {err && <p className="text-[11px] text-red-600">{err}</p>}
        </div>
      </div>
      <input ref={inputRef} type="file" accept={ACCEPT} className="hidden"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ""; }} />
    </div>
  );
}

// Multi-file drag & drop uploader — returns uploaded URLs via onUploaded.
export function MultiImageUpload({ onUploaded, folder = "products", max = 8 }: {
  onUploaded: (urls: string[]) => void; folder?: string; max?: number;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [items, setItems] = useState<UploadState[]>([]);
  const [busy, setBusy] = useState(false);

  const uploadOne = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const form = new FormData();
      form.set("file", file);
      form.set("folder", folder);
      fetch("/api/admin/media", { method: "POST", body: form, credentials: "include" })
        .then(async (r) => {
          const d = await r.json();
          if (!r.ok || !d.success) throw new Error(d.error ?? "Upload failed");
          resolve(d.data.url);
        })
        .catch(reject);
    });

  const uploadMany = async (files: FileList | File[]) => {
    const list = Array.from(files).slice(0, max);
    if (!list.length) return;
    setBusy(true);
    const states: UploadState[] = list.map((f) => ({ file: f, preview: URL.createObjectURL(f), progress: 10 }));
    setItems(states);
    const done: string[] = [];
    for (let i = 0; i < list.length; i++) {
      try {
        const url = await uploadOne(list[i]);
        done.push(url);
        setItems((prev) => prev.map((p, j) => j === i ? { ...p, progress: 100, url } : p));
      } catch (e) {
        setItems((prev) => prev.map((p, j) => j === i ? { ...p, progress: -1, error: e instanceof Error ? e.message : "Failed" } : p));
      }
    }
    if (done.length) onUploaded(done);
    setBusy(false);
    setTimeout(() => setItems([]), 2500);
  };

  return (
    <div>
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => { e.preventDefault(); setDragOver(false); uploadMany(e.dataTransfer.files); }}
        onClick={() => inputRef.current?.click()}
        className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-6 text-center transition ${
          dragOver ? "border-[#78364D] bg-[#78364D]/5" : "border-black/15 bg-black/[0.02] hover:border-[#78364D]/50"
        }`}
      >
        {busy ? <Loader2 size={20} className="animate-spin text-[#78364D]" /> : <Upload size={20} className="text-ink-soft" />}
        <p className="text-xs text-ink-soft">
          {busy ? "Uploading…" : <>Drag &amp; drop photos here or <span className="font-medium text-[#78364D]">browse files</span></>}
        </p>
        <p className="text-[10px] text-ink-soft/60">JPEG, PNG, WebP, AVIF · max 8MB each · up to {max} images</p>
      </div>
      {items.length > 0 && (
        <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6">
          {items.map((it, i) => (
            <div key={i} className="relative aspect-square overflow-hidden rounded-lg border border-black/10">
              <img src={it.preview} alt="" className="h-full w-full object-cover" />
              {it.progress !== 100 && it.progress !== -1 && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/30 text-[10px] font-medium text-white">{it.progress}%</div>
              )}
              {it.progress === -1 && <div className="absolute inset-0 flex items-center justify-center bg-red-500/70 text-[9px] font-medium text-white">Failed</div>}
            </div>
          ))}
        </div>
      )}
      <input ref={inputRef} type="file" accept={ACCEPT} multiple className="hidden"
        onChange={(e) => { if (e.target.files?.length) uploadMany(e.target.files); e.target.value = ""; }} />
    </div>
  );
}
