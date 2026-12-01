"use client";

import { useEffect, useState } from "react";
import { api, qs } from "./ui";
import { Field, Input, Select, Checkbox, Button, Spinner } from "./ui";

export interface SettingsField {
  key: string; label: string;
  type: "text" | "number" | "checkbox" | "color" | "textarea" | "select" | "password";
  options?: { value: string; label: string }[];
  hint?: string;
}

export function SettingsEditor({ group, fields, onSaved }: { group: string; fields: SettingsField[]; onSaved?: () => void }) {
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [loadedGroup, setLoadedGroup] = useState<string | null>(null);
  const loading = loadedGroup !== group;
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    api<{ values: Record<string, unknown> }>(`/api/admin/settings/${group}`)
      .then((d) => { if (alive) { setValues(d.values ?? {}); setLoadedGroup(group); } })
      .catch(() => { if (alive) { setValues({}); setLoadedGroup(group); } });
    return () => { alive = false; };
  }, [group]);

  const set = (k: string, v: unknown) => setValues((s) => ({ ...s, [k]: v }));

  const save = async () => {
    setSaving(true); setMsg(null);
    try {
      await api(`/api/admin/settings/${group}`, { method: "PUT", json: { values } });
      setMsg("Saved successfully");
      onSaved?.();
    } catch (e) { setMsg(e instanceof Error ? e.message : "Save failed"); }
    finally { setSaving(false); }
  };

  if (loading) return <div className="flex justify-center py-16"><Spinner /></div>;

  return (
    <div className="max-w-2xl space-y-4">
      {fields.map((f) => (
        <Field key={f.key} label={f.label} hint={f.hint}>
          {f.type === "textarea" ? (
            <textarea rows={3} value={String(values[f.key] ?? "")} onChange={(e) => set(f.key, e.target.value)}
              className="w-full rounded-md border border-black/10 bg-white px-3 py-2 text-sm outline-none focus:border-[#78364D]" />
          ) : f.type === "checkbox" ? (
            <Checkbox checked={!!values[f.key]} onChange={(e) => set(f.key, e.target.checked)} label={f.label} />
          ) : f.type === "select" ? (
            <Select value={String(values[f.key] ?? "")} onChange={(e) => set(f.key, e.target.value)}>
              {(f.options ?? []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </Select>
          ) : f.type === "color" ? (
            <div className="flex items-center gap-2">
              <input type="color" value={String(values[f.key] ?? "#78364D")} onChange={(e) => set(f.key, e.target.value)}
                className="h-10 w-14 cursor-pointer rounded-md border border-black/10" />
              <Input value={String(values[f.key] ?? "")} onChange={(e) => set(f.key, e.target.value)} placeholder="#78364D" />
            </div>
          ) : (
            <Input type={f.type === "number" ? "number" : f.type === "password" ? "password" : "text"}
              value={String(values[f.key] ?? "")} onChange={(e) => set(f.key, f.type === "number" ? (e.target.value === "" ? "" : Number(e.target.value)) : e.target.value)} />
          )}
        </Field>
      ))}
      <div className="flex items-center gap-3 pt-2">
        <Button onClick={save} disabled={saving}>{saving ? "Saving…" : "Save Changes"}</Button>
        {msg && <span className={`text-sm ${msg.includes("failed") || msg.includes("error") ? "text-red-600" : "text-green-700"}`}>{msg}</span>}
      </div>
    </div>
  );
}
