"use client";
import { PageHeader } from "@/components/admin/ui";
import { SettingsEditor, type SettingsField } from "@/components/admin/settings-editor";

const FIELDS: SettingsField[] = [
  { key: "charge", label: "Shipping Charge (₹)", type: "number" },
  { key: "freeAbove", label: "Free Shipping Above (₹)", type: "number", hint: "0 = always charge" },
  { key: "estimatedDelivery", label: "Estimated Delivery Text", type: "text", hint: "e.g. Delivery in 3–5 business days" },
  { key: "returnDays", label: "Return Window (days)", type: "number" },
  { key: "returnEligible", label: "Returns Enabled", type: "checkbox" },
];
export default function ShippingPage() {
  return <div><PageHeader title="Shipping Settings" /><SettingsEditor group="shipping" fields={FIELDS} /></div>;
}
