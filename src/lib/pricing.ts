import { prisma } from "./prisma";
import { loadPayment, loadShipping } from "./settings";
import type { Prisma } from "@prisma/client";

export interface PricedItem {
  productId: string;
  variantId?: string | null;
  size?: string | null;
  color?: string | null;
  quantity: number;
}

export interface PricedLine {
  productId: string;
  variantId: string | null;
  name: string;
  sku: string | null;
  slug: string;
  image: string | null;
  size: string | null;
  color: string | null;
  unitPrice: number;
  mrp: number;
  quantity: number;
  total: number;
  stock: number;
}

export interface PricingResult {
  items: PricedLine[];
  subtotal: number;
  mrpTotal: number;
  itemDiscount: number;
  shippingCharge: number;
  codCharge: number;
  couponDiscount: number;
  couponCode: string | null;
  total: number;
  errors: string[];
}

// Load products + variants and compute authoritative prices server-side.
export async function priceCart(items: PricedItem[]): Promise<PricingResult> {
  const errors: string[] = [];
  const lines: PricedLine[] = [];

  const productIds = [...new Set(items.map((i) => i.productId))];
  const variantIds = items.map((i) => i.variantId).filter(Boolean) as string[];

  const [products, variants] = await Promise.all([
    prisma.product.findMany({
      where: { id: { in: productIds }, status: "published" },
      include: {
        images: { orderBy: { sortOrder: "asc" }, take: 1 },
        variants: true,
      },
    }),
    variantIds.length
      ? prisma.productVariant.findMany({ where: { id: { in: variantIds } } })
      : Promise.resolve([]),
  ]);
  const productMap = new Map(products.map((p) => [p.id, p]));
  const variantMap = new Map(variants.map((v) => [v.id, v]));

  for (const item of items) {
    const qty = Math.max(1, Math.floor(item.quantity));
    const product = productMap.get(item.productId);
    if (!product) {
      errors.push(`Product unavailable: ${item.productId}`);
      continue;
    }

    let unitPrice = product.price;
    const mrp = product.mrp;
    let sku = product.sku;
    let stock = product.stock;
    let size = item.size ?? null;
    let color = item.color ?? null;
    let variantId: string | null = item.variantId ?? null;

    if (item.variantId) {
      const v = variantMap.get(item.variantId);
      if (!v || v.productId !== product.id || !v.isActive) {
        errors.push(`Variant unavailable for ${product.name}`);
        continue;
      }
      variantId = v.id;
      if (v.price != null) unitPrice = v.price;
      sku = v.sku ?? sku;
      stock = v.stock;
      size = v.size ?? size;
      color = v.color ?? color;
    } else if (product.variants.length > 0) {
      // No variant chosen but variants exist — try match by size/color
      const match = product.variants.find(
        (v) =>
          v.isActive &&
          (!size || v.size === size) &&
          (!color || (v.color ?? "").toLowerCase() === color.toLowerCase())
      );
      if (match) {
        variantId = match.id;
        if (match.price != null) unitPrice = match.price;
        sku = match.sku ?? sku;
        stock = match.stock;
        size = match.size ?? size;
        color = match.color ?? color;
      }
    }

    if (stock < qty) {
      errors.push(`Only ${stock} left of ${product.name}${size ? ` (size ${size})` : ""}`);
      continue;
    }

    lines.push({
      productId: product.id,
      variantId,
      name: product.name,
      sku,
      slug: product.slug,
      image: product.images[0]?.url ?? null,
      size,
      color,
      unitPrice,
      mrp,
      quantity: qty,
      total: unitPrice * qty,
      stock,
    });
  }

  const subtotal = lines.reduce((s, l) => s + l.total, 0);
  const mrpTotal = lines.reduce((s, l) => s + l.mrp * l.quantity, 0);
  const itemDiscount = mrpTotal - subtotal;

  const shipping = await loadShipping();
  const payment = await loadPayment();

  const shippingCharge =
    subtotal === 0 || subtotal >= shipping.freeAbove ? 0 : shipping.charge;
  const codCharge = payment.codEnabled ? shipping.codCharge ?? 0 : 0;

  return {
    items: lines,
    subtotal,
    mrpTotal,
    itemDiscount,
    shippingCharge,
    codCharge,
    couponDiscount: 0,
    couponCode: null,
    total: subtotal + shippingCharge + codCharge,
    errors,
  };
}

export interface CouponCheck {
  valid: boolean;
  code?: string;
  discount?: number;
  freeShipping?: boolean;
  message?: string;
}

export async function validateCoupon(
  code: string,
  subtotal: number,
  productIds: string[],
  categoryIds: string[]
): Promise<CouponCheck> {
  const coupon = await prisma.coupon.findUnique({ where: { code: code.trim().toUpperCase() } });
  if (!coupon || !coupon.isActive) return { valid: false, message: "Invalid coupon code" };
  const now = new Date();
  if (coupon.startsAt && coupon.startsAt > now) return { valid: false, message: "Coupon not active yet" };
  if (coupon.expiresAt && coupon.expiresAt < now) return { valid: false, message: "Coupon expired" };
  if (coupon.usageLimit != null && coupon.usedCount >= coupon.usageLimit)
    return { valid: false, message: "Coupon usage limit reached" };
  if (subtotal < coupon.minOrderValue)
    return { valid: false, message: `Minimum order ₹${coupon.minOrderValue} required` };

  // Category/product scoping
  const scopedCat = (coupon.categoryIds as string[] | null) ?? null;
  const scopedProd = (coupon.productIds as string[] | null) ?? null;
  if (scopedProd?.length && !productIds.some((id) => scopedProd.includes(id)))
    return { valid: false, message: "Coupon not applicable to these items" };
  if (scopedCat?.length && !categoryIds.some((id) => scopedCat.includes(id)))
    return { valid: false, message: "Coupon not applicable to these items" };

  let discount = 0;
  let freeShipping = false;
  if (coupon.type === "percent") {
    discount = Math.round((subtotal * coupon.value) / 100);
    if (coupon.maxDiscount) discount = Math.min(discount, coupon.maxDiscount);
  } else if (coupon.type === "fixed") {
    discount = Math.min(coupon.value, subtotal);
  } else if (coupon.type === "free_shipping") {
    freeShipping = true;
  }

  return { valid: true, code: coupon.code, discount, freeShipping, message: "Coupon applied" };
}
