import type { Metadata } from "next";
import { loadShipping, loadPayment } from "@/lib/settings";
import { CheckoutForm } from "@/components/storefront/checkout-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default async function Checkout() {
  const [shipping, payment] = await Promise.all([loadShipping(), loadPayment()]);
  return <CheckoutForm shipping={shipping} payment={payment} />;
}
