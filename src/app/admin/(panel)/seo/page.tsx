"use client";
import { PageHeader } from "@/components/admin/ui";
import { SettingsEditor, type SettingsField } from "@/components/admin/settings-editor";

const FIELDS: SettingsField[] = [
  { key: "siteTitle", label: "Default Site Title", type: "text", hint: "Used when a page has no SEO title" },
  { key: "defaultDescription", label: "Default Meta Description", type: "textarea" },
  { key: "ogImage", label: "Default OG Image URL", type: "text" },
];
export default function SeoPage() {
  return <div><PageHeader title="SEO Management" subtitle="Site-wide defaults — page/product SEO is edited on each entity" /><SettingsEditor group="seo" fields={FIELDS} /></div>;
}
