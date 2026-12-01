"use client";
import { PageHeader } from "@/components/admin/ui";
import { SettingsEditor, type SettingsField } from "@/components/admin/settings-editor";

const FIELDS: SettingsField[] = [
  { key: "siteName", label: "Site Name", type: "text" },
  { key: "tagline", label: "Tagline", type: "text" },
  { key: "logo", label: "Logo URL", type: "text" },
  { key: "mobileLogo", label: "Mobile Logo URL", type: "text" },
  { key: "favicon", label: "Favicon URL", type: "text" },
  { key: "announcementText", label: "Announcement Bar Text", type: "text" },
  { key: "announcementLink", label: "Announcement Link", type: "text" },
  { key: "whatsappNumber", label: "WhatsApp Number", type: "text", hint: "Digits only with country code" },
  { key: "email", label: "Contact Email", type: "text" },
  { key: "phone", label: "Phone", type: "text" },
  { key: "address", label: "Store Address", type: "textarea" },
  { key: "currency", label: "Currency", type: "text" },
];
export default function SettingsPage() {
  return <div><PageHeader title="Website Settings" subtitle="Brand, contact and announcement bar" /><SettingsEditor group="site" fields={FIELDS} /></div>;
}
