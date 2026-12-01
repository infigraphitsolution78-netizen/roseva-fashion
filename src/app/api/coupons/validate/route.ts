import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { fail, ok } from "@/lib/api-utils";
import { priceCart, validateCoupon } from "@/lib/pricing";

const schema = z.object({
  code: z.string().min(2),
  items: z.array(
    z.object({
      productId: z.string(),
      variantId: z.string().nullish(),
      size: z.string().nullish(),
      color: z.string().nullish(),
      quantity: z.number().int().min(1).max(10),
    })
  ),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return fail("Invalid request");

  const priced = await priceCart(parsed.data.items);
  if (priced.errors.length) return fail(priced.errors[0]);

  const productIds = priced.items.map((i) => i.productId);
  const catIds = (
    await prisma.product.findMany({
      where: { id: { in: productIds } },
      select: { categoryId: true },
    })
  )
    .map((p) => p.categoryId)
    .filter(Boolean) as string[];

  const check = await validateCoupon(parsed.data.code, priced.subtotal, productIds, catIds);
  if (!check.valid) return fail(check.message ?? "Invalid coupon");

  // Recompute totals including coupon
  const shipping = priced.shippingCharge;
  const discount = check.freeShipping ? 0 : check.discount ?? 0;
  const shippingCharge = check.freeShipping ? 0 : shipping;
  return ok({
    code: check.code,
    discount,
    freeShipping: !!check.freeShipping,
    shippingCharge,
    subtotal: priced.subtotal,
    total: priced.subtotal - discount + shippingCharge + priced.codCharge,
  });
}
