import { loadShipping, loadPayment } from "@/lib/settings";
import { queryProducts } from "@/lib/catalog";
import { toCardData } from "@/lib/storefront-types";
import { BagPage } from "@/components/storefront/bag-page";

export const dynamic = "force-dynamic";
export const metadata = { title: "Shopping Bag", robots: { index: false } };

export default async function Bag() {
  const [shipping, payment, suggested] = await Promise.all([
    loadShipping(), loadPayment(),
    queryProducts({ bestSeller: true, limit: 8 }),
  ]);
  return <BagPage shipping={shipping} payment={payment} suggested={suggested.products.map((p) => toCardData(p))} />;
}
