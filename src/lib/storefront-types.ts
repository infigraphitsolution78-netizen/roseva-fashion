// Serializable product shape used by storefront components (safe to pass from server to client)
export interface ProductCardData {
  id: string;
  name: string;
  slug: string;
  price: number;
  mrp: number;
  image: string | null;
  image2: string | null;
  categoryName?: string | null;
  categorySlug?: string | null;
  badge?: "new" | "bestseller" | "trending" | "sale" | null;
  outOfStock: boolean;
  colors: { name: string; hex?: string }[];
  sizes: string[];
  ratingAvg: number;
  ratingCount: number;
}

export function toCardData(p: {
  id: string; name: string; slug: string; price: number; mrp: number;
  isNewArrival: boolean; isBestSeller: boolean; isTrending: boolean; isOnSale: boolean;
  ratingAvg: number; ratingCount: number; stock: number;
  colors?: unknown; images?: { url: string }[]; category?: { name: string; slug: string } | null;
  variants?: { size: string | null; color: string | null; stock: number; isActive?: boolean }[];
}): ProductCardData {
  const colors = Array.isArray(p.colors)
    ? (p.colors as { name?: string; hex?: string }[]).filter((c) => c?.name).map((c) => ({ name: c.name!, hex: c.hex }))
    : [];
  const variantColors = (p.variants ?? [])
    .filter((v) => v.isActive !== false && v.color)
    .map((v) => ({ name: v.color as string }));
  const merged: { name: string; hex?: string }[] = [...colors];
  for (const vc of variantColors) {
    if (!merged.some((m) => m.name.toLowerCase() === vc.name.toLowerCase())) merged.push(vc);
  }
  const sizes = [...new Set((p.variants ?? []).filter((v) => v.isActive !== false && v.size).map((v) => v.size as string))];
  const hasVariants = (p.variants ?? []).some((v) => v.isActive !== false && v.stock > 0);
  const outOfStock = p.variants && p.variants.length > 0 ? !hasVariants : p.stock <= 0;

  const badge = p.isNewArrival ? "new" : p.isBestSeller ? "bestseller" : p.isTrending ? "trending" : p.isOnSale ? "sale" : null;

  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    price: p.price,
    mrp: p.mrp,
    image: p.images?.[0]?.url ?? null,
    image2: p.images?.[1]?.url ?? null,
    categoryName: p.category?.name ?? null,
    categorySlug: p.category?.slug ?? null,
    badge,
    outOfStock,
    colors: merged.slice(0, 5),
    sizes,
    ratingAvg: p.ratingAvg,
    ratingCount: p.ratingCount,
  };
}
