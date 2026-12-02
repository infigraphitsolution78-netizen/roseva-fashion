import { loadShipping, loadPayment } from "@/lib/settings";
import { cachedProducts } from "@/lib/cached";
import { toCardData } from "@/lib/storefront-types";
import { BagPage } from "@/components/storefront/bag-page";

export const dynamic = "force-dynamic";
export const metadata = { title: "Shopping Bag", robots: { index: false } };

export default async function Bag() {
  const [shipping, payment, suggested] = await Promise.all([
    loadShipping(), loadPayment(),
    cachedProducts({ bestSeller: true, limit: 8 }),
  ]);
  return <BagPage shipping={shipping} payment={payment} suggested={suggested.products.map((p) => toCardData(p))} />;
}
