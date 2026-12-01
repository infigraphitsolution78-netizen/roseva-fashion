import { getProductBySlug, getRelatedProducts } from "@/lib/catalog";
import { ok } from "@/lib/api-utils";
import { toCardData } from "@/lib/storefront-types";

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return ok(null);
  const related = await getRelatedProducts(product.id, product.categoryId, 8);
  return ok({
    product,
    related: related.map((p) => toCardData(p)),
  });
}
