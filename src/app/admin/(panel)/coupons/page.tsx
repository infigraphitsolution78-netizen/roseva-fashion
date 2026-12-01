"use client";

import { useEffect, useState, useCallback } from "react";
import { api, PageHeader, Button, Modal, Field, Input, Textarea, Select, Checkbox, Badge, Table, Spinner, ConfirmDialog, useToast } from "@/components/admin/ui";

interface Coupon {
  id: string; code: string; type: string; value: number; minOrderValue: number; maxDiscount: number | null;
  usageLimit: number | null; usedCount: number; freeShipping: boolean; isActive: boolean;
  startsAt: string | null; expiresAt: string | null; description?: string | null;
}
const EMPTY = { code: "", type: "percent", value: "", minOrderValue: "", maxDiscount: "", usageLimit: "", freeShipping: false, isActive: true, startsAt: "", expiresAt: "" };

export default function CouponsPage() {
  const [rows, setRows] = useState<Coupon[] | null>(null);
  const [modal, setModal] = useState<{ open: boolean; editing: Coupon | null }>({ open: false, editing: null });
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [delId, setDelId] = useState<string | null>(null);
  const toast = useToast();
  const set = (k: string, v: unknown) => setForm((f) => ({ ...f, [k]: v }));

  const load = useCallback(() => api<Coupon[]>("/api/admin/coupons").then(setRows).catch(() => {}), []);
  useEffect(() => { load(); }, [load]);

  const openNew = () => { setForm(EMPTY); setModal({ open: true, editing: null }); };
  const openEdit = (c: Coupon) => {
    setForm({
      code: c.code, type: c.type, value: String(c.value), minOrderValue: String(c.minOrderValue),
      maxDiscount: c.maxDiscount != null ? String(c.maxDiscount) : "", usageLimit: c.usageLimit != null ? String(c.usageLimit) : "",
      freeShipping: c.freeShipping, isActive: c.isActive,
      startsAt: c.startsAt ? c.startsAt.slice(0, 10) : "", expiresAt: c.expiresAt ? c.expiresAt.slice(0, 10) : "",
    });
    setModal({ open: true, editing: c });
  };

  const save = async () => {
    if (!form.code.trim()) { toast("Code required", "error"); return; }
    setSaving(true);
    try {
      const payload = { ...form, value: Number(form.value) || 0, minOrderValue: form.minOrderValue === "" ? 0 : Number(form.minOrderValue) };
      if (modal.editing) await api(`/api/admin/coupons/${modal.editing.id}`, { method: "PUT", json: payload });
      else await api("/api/admin/coupons", { json: payload });
      toast("Coupon saved"); setModal({ open: false, editing: null }); load();
    } catch (e) { toast(e instanceof Error ? e.message : "Failed", "error"); }
    finally { setSaving(false); }
  };

  const remove = async () => {
    if (!delId) return;
    try { await api(`/api/admin/coupons/${delId}`, { method: "DELETE" }); toast("Deleted"); load(); }
    catch (e) { toast(e instanceof Error ? e.message : "Failed", "error"); }
  };

  return (
    <div>
      <PageHeader title="Coupons & Offers" subtitle="Discount codes and promotions" actions={<Button onClick={openNew}>+ New Coupon</Button>} />
      {!rows ? <div className="flex justify-center py-16"><Spinner /></div> : (
        <Table head={["Code", "Discount", "Min Order", "Usage", "Valid", "Status", "Actions"]}>
          {rows.map((c) => (
            <tr key={c.id} className="hover:bg-black/[0.02]">
              <td className="px-4 py-3 font-mono font-semibold text-primary">{c.code}</td>
              <td className="px-4 py-3">{c.type === "free_shipping" ? "Free shipping" : c.type === "percent" ? `${c.value}%${c.maxDiscount ? ` (max ₹${c.maxDiscount})` : ""}` : `₹${c.value}`}</td>
              <td className="px-4 py-3 text-ink-soft">{c.minOrderValue > 0 ? `₹${c.minOrderValue}` : "—"}</td>
              <td className="px-4 py-3 text-ink-soft">{c.usedCount}{c.usageLimit ? ` / ${c.usageLimit}` : ""}</td>
              <td className="px-4 py-3 text-xs text-ink-soft">
                {c.startsAt ? new Date(c.startsAt).toLocaleDateString("en-IN") : "—"} → {c.expiresAt ? new Date(c.expiresAt).toLocaleDateString("en-IN") : "∞"}
              </td>
              <td className="px-4 py-3">{c.isActive ? <Badge tone="green">Active</Badge> : <Badge tone="gray">Off</Badge>}</td>
              <td className="px-4 py-3">
                <div className="flex gap-1">
                  <button onClick={() => openEdit(c)} className="rounded px-2 py-1 text-xs text-primary hover:bg-primary/5">Edit</button>
                  <button onClick={() => setDelId(c.id)} className="rounded px-2 py-1 text-xs text-red-600 hover:bg-red-50">Del</button>
                </div>
              </td>
            </tr>
          ))}
        </Table>
      )}

      <Modal open={modal.open} onClose={() => setModal({ open: false, editing: null })} title={modal.editing ? "Edit Coupon" : "New Coupon"}>
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Code *"><Input value={form.code} onChange={(e) => set("code", e.target.value.toUpperCase())} placeholder="DIWALI20" /></Field>
            <Field label="Type">
              <Select value={form.type} onChange={(e) => set("type", e.target.value)}>
                <option value="percent">Percentage</option><option value="fixed">Fixed Amount</option><option value="free_shipping">Free Shipping</option>
              </Select>
            </Field>
            {form.type !== "free_shipping" && <Field label={form.type === "percent" ? "Discount %" : "Discount ₹"}><Input type="number" value={form.value} onChange={(e) => set("value", e.target.value)} /></Field>}
            {form.type === "percent" && <Field label="Max Discount ₹ (optional)"><Input type="number" value={form.maxDiscount} onChange={(e) => set("maxDiscount", e.target.value)} /></Field>}
            <Field label="Min Order Value ₹"><Input type="number" value={form.minOrderValue} onChange={(e) => set("minOrderValue", e.target.value)} placeholder="0" /></Field>
            <Field label="Usage Limit (optional)"><Input type="number" value={form.usageLimit} onChange={(e) => set("usageLimit", e.target.value)} placeholder="Unlimited" /></Field>
            <Field label="Starts At"><Input type="date" value={form.startsAt} onChange={(e) => set("startsAt", e.target.value)} /></Field>
            <Field label="Expires At"><Input type="date" value={form.expiresAt} onChange={(e) => set("expiresAt", e.target.value)} /></Field>
          </div>
          <div className="flex gap-5">
            <Checkbox label="Free shipping" checked={form.freeShipping} onChange={(e) => set("freeShipping", e.target.checked)} />
            <Checkbox label="Active" checked={form.isActive} onChange={(e) => set("isActive", e.target.checked)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModal({ open: false, editing: null })}>Cancel</Button>
            <Button onClick={save} disabled={saving}>{saving ? "Saving…" : "Save"}</Button>
          </div>
        </div>
      </Modal>
      <ConfirmDialog open={!!delId} onClose={() => setDelId(null)} onConfirm={remove} title="Delete coupon" message="This coupon will no longer be usable." danger />
    </div>
  );
}
