"use client";

import { useRef, useState } from "react";
import { Upload, Loader2 } from "lucide-react";
import { api } from "./ui";

export function ImageField({ value, onChange, folder = "general", label }: {
  value: string; onChange: (url: string) => void; folder?: string; label?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const upload = async (file: File) => {
    setBusy(true); setErr(null);
    try {
      const form = new FormData();
      form.set("file", file);
      form.set("folder", folder);
      const res = await api<{ url: string }>("/api/admin/media", { form });
      onChange(res.url);
    } catch (e) { setErr(e instanceof Error ? e.message : "Upload failed"); }
    finally { setBusy(false); }
  };

  return (
    <div>
      {label && <span className="mb-1 block text-xs font-medium text-ink-soft">{label}</span>}
      <div className="flex items-start gap-3">
        <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-black/10 bg-black/[0.02]">
          {value ? <img src={value} alt="" className="h-full w-full object-cover" /> : <span className="text-[10px] text-ink-soft">No image</span>}
        </div>
        <div className="flex-1 space-y-2">
          <input value={value} onChange={(e) => onChange(e.target.value)} placeholder="/demo/... or https://..."
            className="h-9 w-full rounded-md border border-black/10 px-3 text-xs outline-none focus:border-[#78364D]" />
          <div className="flex gap-2">
            <button type="button" disabled={busy} onClick={() => inputRef.current?.click()}
              className="flex h-8 items-center gap-1.5 rounded-md border border-black/15 px-3 text-xs hover:border-[#78364D] disabled:opacity-50">
              {busy ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />} Upload
            </button>
            {value && <button type="button" onClick={() => onChange("")} className="h-8 rounded-md px-2 text-xs text-red-600 hover:bg-red-50">Clear</button>}
          </div>
          {err && <p className="text-[11px] text-red-600">{err}</p>}
        </div>
      </div>
      <input ref={inputRef} type="file" accept="image/*,video/*" className="hidden"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ""; }} />
    </div>
  );
}
