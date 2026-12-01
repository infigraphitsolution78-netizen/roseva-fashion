"use client";
import { PageHeader } from "@/components/admin/ui";
import { SettingsEditor, type SettingsField } from "@/components/admin/settings-editor";

const FIELDS: SettingsField[] = [
  { key: "primaryColor", label: "Primary Colour", type: "color" },
  { key: "secondaryColor", label: "Secondary Colour", type: "color" },
  { key: "accentColor", label: "Accent Colour", type: "color" },
  { key: "backgroundColor", label: "Background Colour", type: "color" },
  { key: "textColor", label: "Text Colour", type: "color" },
  { key: "headingFont", label: "Heading Font", type: "select", options: [
    { value: "Playfair Display", label: "Playfair Display" }, { value: "Cormorant Garamond", label: "Cormorant Garamond" },
    { value: "Marcellus", label: "Marcellus" }, { value: "Georgia", label: "Georgia" }] },
  { key: "bodyFont", label: "Body Font", type: "select", options: [
    { value: "DM Sans", label: "DM Sans" }, { value: "Inter", label: "Inter" }, { value: "Jost", label: "Jost" }] },
  { key: "buttonRadius", label: "Button Radius (px)", type: "number" },
  { key: "cardRadius", label: "Card Radius (px)", type: "number" },
  { key: "logoText", label: "Logo Text", type: "text" },
];
export default function ThemePage() {
  return (
    <div>
      <PageHeader title="Theme Customizer" subtitle="Colours, fonts and shape — applied live via CSS variables" />
      <SettingsEditor group="theme" fields={FIELDS} />
      <div className="mt-6 rounded-xl border border-black/5 bg-white p-5">
        <p className="text-xs font-medium uppercase tracking-wider text-ink-soft">Live preview</p>
        <div className="mt-3 flex flex-wrap items-center gap-4">
          <span className="rounded-[var(--radius-btn)] bg-primary px-5 py-2.5 text-xs font-semibold uppercase tracking-widest text-white">Primary Button</span>
          <span className="rounded-[var(--radius-btn)] border border-black/15 px-5 py-2.5 text-xs font-semibold uppercase tracking-widest text-ink">Outline Button</span>
          <span className="rounded-[var(--radius-card)] border border-black/5 bg-white p-3 text-sm text-ink">Sample card — {new Date().toLocaleDateString("en-IN")}</span>
        </div>
      </div>
    </div>
  );
}
