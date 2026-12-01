import { loadSite } from "@/lib/settings";
import { OrderSuccessClient } from "@/components/storefront/order-success-client";

export const dynamic = "force-dynamic";
export const metadata = { title: "Order Confirmed", robots: { index: false } };

export default async function OrderSuccess({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
  const { order } = await searchParams;
  const site = await loadSite();
  return <OrderSuccessClient orderNumber={order} whatsapp={site.whatsappNumber} />;
}
