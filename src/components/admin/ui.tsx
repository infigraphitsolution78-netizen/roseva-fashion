"use client";

import { createContext, useCallback, useContext, useState, type ReactNode, type ButtonHTMLAttributes, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { X, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

// ---------- Toast ----------
interface Toast { id: number; msg: string; type: "success" | "error" | "info" }
const ToastCtx = createContext<(msg: string, type?: Toast["type"]) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((msg: string, type: Toast["type"] = "success") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, msg, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2">
        {toasts.map((t) => (
          <div key={t.id} className={cn(
            "rounded-lg px-4 py-2.5 text-sm text-white shadow-lg",
            t.type === "success" ? "bg-green-700" : t.type === "error" ? "bg-red-700" : "bg-ink"
          )}>
            {t.msg}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

// ---------- Controls ----------
type BtnVariant = "primary" | "outline" | "danger" | "ghost";
export function Button({ variant = "primary", className, children, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant }) {
  const styles: Record<BtnVariant, string> = {
    primary: "bg-[#78364D] text-white hover:bg-[#5f2a3e]",
    outline: "border border-black/15 text-ink hover:border-[#78364D] hover:text-[#78364D]",
    danger: "bg-red-700 text-white hover:bg-red-800",
    ghost: "text-ink-soft hover:bg-black/5 hover:text-ink",
  };
  return (
    <button className={cn("inline-flex h-10 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium transition disabled:opacity-50", styles[variant], className)} {...props}>
      {children}
    </button>
  );
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn("h-10 w-full rounded-md border border-black/10 bg-white px-3 text-sm outline-none focus:border-[#78364D]", className)} {...props} />;
}
export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn("w-full rounded-md border border-black/10 bg-white px-3 py-2 text-sm outline-none focus:border-[#78364D]", className)} {...props} />;
}
export function Select({ className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn("h-10 w-full rounded-md border border-black/10 bg-white px-3 text-sm outline-none focus:border-[#78364D]", className)} {...props}>{children}</select>;
}
export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-ink-soft">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-ink-soft/70">{hint}</span>}
    </label>
  );
}
export function Checkbox({ className, label, ...props }: InputHTMLAttributes<HTMLInputElement> & { label?: string }) {
  return (
    <label className="flex items-center gap-2 text-sm text-ink">
      <input type="checkbox" className={cn("h-4 w-4 accent-[#78364D]", className)} {...props} />
      {label}
    </label>
  );
}

// ---------- Display ----------
export function Badge({ children, tone = "gray" }: { children: ReactNode; tone?: "gray" | "green" | "red" | "amber" | "rose" }) {
  const tones = { gray: "bg-black/5 text-ink-soft", green: "bg-green-100 text-green-800", red: "bg-red-100 text-red-800", amber: "bg-amber-100 text-amber-800", rose: "bg-rose-100 text-rose-800" };
  return <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium", tones[tone])}>{children}</span>;
}
export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("rounded-xl border border-black/5 bg-white p-5 shadow-sm", className)}>{children}</div>;
}
export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="font-heading text-2xl font-semibold text-ink">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-ink-soft">{subtitle}</p>}
      </div>
      {actions && <div className="flex gap-2">{actions}</div>}
    </div>
  );
}
export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn("h-5 w-5 animate-spin text-[#78364D]", className)} />;
}
export function EmptyState({ title = "Nothing here yet", hint }: { title?: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-black/10 py-16 text-center">
      <p className="font-medium text-ink">{title}</p>
      {hint && <p className="mt-1 text-sm text-ink-soft">{hint}</p>}
    </div>
  );
}
export function Table({ head, children }: { head: ReactNode[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-black/5 bg-white">
      <table className="w-full min-w-[640px] text-sm">
        <thead>
          <tr className="border-b border-black/5 bg-black/[0.02] text-left">
            {head.map((h, i) => <th key={i} className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-ink-soft">{h}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-black/5">{children}</tbody>
      </table>
    </div>
  );
}
export function Pagination({ page, pages, onPage }: { page: number; pages: number; onPage: (p: number) => void }) {
  if (pages <= 1) return null;
  return (
    <div className="mt-4 flex items-center justify-center gap-2">
      <Button variant="outline" disabled={page <= 1} onClick={() => onPage(page - 1)}>Prev</Button>
      <span className="text-sm text-ink-soft">{page} / {pages}</span>
      <Button variant="outline" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</Button>
    </div>
  );
}

// ---------- Modal & Confirm ----------
export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title?: string; children: ReactNode; wide?: boolean }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className={cn("relative max-h-[90vh] w-full overflow-y-auto rounded-xl bg-white p-6 shadow-2xl", wide ? "max-w-4xl" : "max-w-lg")}>
        <div className="mb-4 flex items-center justify-between">
          {title && <h3 className="font-heading text-lg text-ink">{title}</h3>}
          <button onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-black/5" aria-label="Close"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}
export function ConfirmDialog({ open, onClose, onConfirm, title, message, danger }: { open: boolean; onClose: () => void; onConfirm: () => void; title: string; message: string; danger?: boolean }) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <p className="text-sm text-ink-soft">{message}</p>
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button variant={danger ? "danger" : "primary"} onClick={() => { onConfirm(); onClose(); }}>Confirm</Button>
      </div>
    </Modal>
  );
}

// ---------- Client API helper ----------
export class ApiError extends Error { status: number; constructor(msg: string, status: number) { super(msg); this.status = status; } }
export async function api<T = unknown>(path: string, opts?: { method?: string; json?: unknown; form?: FormData }): Promise<T> {
  const res = await fetch(path, {
    method: opts?.method ?? (opts?.json !== undefined || opts?.form ? "POST" : "GET"),
    headers: opts?.form ? undefined : opts?.json !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: opts?.form ?? (opts?.json !== undefined ? JSON.stringify(opts.json) : undefined),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success === false) throw new ApiError(data.error ?? `Request failed (${res.status})`, res.status);
  return (data.data ?? data) as T;
}
export const qs = (obj: Record<string, string | number | undefined | null>) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(obj)) if (v !== undefined && v !== null && v !== "") p.set(k, String(v));
  const s = p.toString();
  return s ? `?${s}` : "";
};
