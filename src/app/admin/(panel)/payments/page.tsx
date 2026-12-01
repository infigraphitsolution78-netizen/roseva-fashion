"use client";
import { PageHeader } from "@/components/admin/ui";
import { SettingsEditor, type SettingsField } from "@/components/admin/settings-editor";

const FIELDS: SettingsField[] = [
  { key: "codEnabled", label: "Cash on Delivery Enabled", type: "checkbox" },
  { key: "codCharge", label: "COD Charge (₹)", type: "number" },
  { key: "onlineEnabled", label: "Online Payment Enabled", type: "checkbox", hint: "Enable only after configuring a payment gateway" },
  { key: "onlineProvider", label: "Payment Provider", type: "select", options: [{ value: "", label: "None" }, { value: "razorpay", label: "Razorpay (coming soon)" }, { value: "stripe", label: "Stripe (coming soon)" }] },
];
export default function PaymentsPage() {
  return <div><PageHeader title="Payment Settings" /><SettingsEditor group="payment" fields={FIELDS} /></div>;
}
