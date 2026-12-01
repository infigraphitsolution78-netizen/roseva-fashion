import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { fail, ok } from "@/lib/api-utils";
import { priceCart, validateCoupon } from "@/lib/pricing";
import { loadPayment, loadShipping } from "@/lib/settings";
import { generateOrderNumber } from "@/lib/utils";

const itemSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().nullish(),
  size: z.string().nullish(),
  color: z.string().nullish(),
  quantity: z.number().int().min(1).max(10),
});

const orderSchema = z.object({
  customerName: z.string().min(2),
  customerPhone: z.string().min(8).max(15),
  customerEmail: z.string().email().optional().or(z.literal("")),
  address: z.string().min(5),
  apartment: z.string().optional().or(z.literal("")),
  landmark: z.string().optional().or(z.literal("")),
  city: z.string().min(2),
  state: z.string().min(2),
  pinCode: z.string().regex(/^[1-9][0-9]{5}$/, "Enter a valid 6-digit PIN code"),
  notes: z.string().optional(),
  paymentMethod: z.enum(["cod", "online"]).default("cod"),
  couponCode: z.string().optional(),
  items: z.array(itemSchema).min(1).max(50),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = orderSchema.safeParse(body);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Invalid order data");
  }
  const data = parsed.data;

  const payment = await loadPayment();
  if (data.paymentMethod === "cod" && !payment.codEnabled)
    return fail("Cash on Delivery is currently unavailable");
  if (data.paymentMethod === "online" && !payment.onlineEnabled)
    return fail("Online payment is currently unavailable. Please choose Cash on Delivery.");

  // Authoritative pricing
  const priced = await priceCart(data.items);
  if (priced.errors.length || priced.items.length === 0)
    return fail(priced.errors[0] ?? "Your cart could not be processed", 422);

  let couponCode: string | null = null;
  let couponDiscount = 0;
  let shippingCharge = priced.shippingCharge;

  if (data.couponCode?.trim()) {
    const productIds = priced.items.map((i) => i.productId);
    const catIds = (
      await prisma.product.findMany({
        where: { id: { in: productIds } },
        select: { categoryId: true },
      })
    )
      .map((p) => p.categoryId)
      .filter(Boolean) as string[];

    const check = await validateCoupon(
      data.couponCode,
      priced.subtotal,
      productIds,
      catIds
    );
    if (!check.valid) return fail(check.message ?? "Invalid coupon", 422);
    couponCode = check.code!;
    couponDiscount = check.discount ?? 0;
    if (check.freeShipping) shippingCharge = 0;
  }

  const total = priced.subtotal - couponDiscount + shippingCharge + priced.codCharge;
  if (total < 0) return fail("Invalid order total", 422);

  const shipping = await loadShipping();

  // Create order transactionally with stock decrement
  const result = await prisma.$transaction(async (tx) => {
    // Re-verify stock inside transaction
    for (const line of priced.items) {
      if (line.variantId) {
        const v = await tx.productVariant.findUnique({ where: { id: line.variantId } });
        if (!v || v.stock < line.quantity)
          throw new Error(`Insufficient stock for ${line.name}`);
        await tx.productVariant.update({
          where: { id: line.variantId },
          data: { stock: { decrement: line.quantity } },
        });
      } else {
        const p = await tx.product.findUnique({ where: { id: line.productId } });
        const variantCount = await tx.productVariant.count({ where: { productId: line.productId, isActive: true } });
        if (variantCount === 0) {
          if (!p || p.stock < line.quantity)
            throw new Error(`Insufficient stock for ${line.name}`);
          await tx.product.update({
            where: { id: line.productId },
            data: { stock: { decrement: line.quantity }, soldCount: { increment: line.quantity } },
          });
        }
      }
      if (line.variantId) {
        await tx.product.update({
          where: { id: line.productId },
          data: { soldCount: { increment: line.quantity } },
        });
      }
    }

    const orderNumber = generateOrderNumber();
    const order = await tx.order.create({
      data: {
        orderNumber,
        customerName: data.customerName,
        customerPhone: data.customerPhone,
        customerEmail: data.customerEmail || null,
        address: data.address,
        apartment: data.apartment || null,
        landmark: data.landmark || null,
        city: data.city,
        state: data.state,
        pinCode: data.pinCode,
        status: "pending",
        paymentMethod: data.paymentMethod,
        paymentStatus: "pending",
        couponCode,
        subtotal: priced.subtotal,
        discount: priced.itemDiscount + couponDiscount,
        shippingCharge,
        codCharge: priced.codCharge,
        total,
        notes: data.notes || null,
        items: {
          create: priced.items.map((l) => ({
            productId: l.productId,
            name: l.name,
            sku: l.sku,
            size: l.size,
            color: l.color,
            image: l.image,
            price: l.unitPrice,
            mrp: l.mrp,
            quantity: l.quantity,
            total: l.total,
          })),
        },
      },
      include: { items: true },
    });

    if (couponCode) {
      await tx.coupon.updateMany({
        where: { code: couponCode },
        data: { usedCount: { increment: 1 } },
      });
    }

    return order;
  });

  return ok({
    orderNumber: result.orderNumber,
    total: result.total,
    estimatedDelivery: shipping.estimatedDelivery,
    whatsappMessage: buildWhatsAppMessage(result.orderNumber, result.customerName, result.total),
  });
}

function buildWhatsAppMessage(orderNumber: string, name: string, total: number) {
  return `Hi ROSÉVA! I just placed order ${orderNumber} (${name}, ₹${total}). Please share the order confirmation.`;
}

// GET /api/orders/track?orderNumber=RV-...&phone=98...
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const orderNumber = sp.get("orderNumber")?.trim();
  const phone = sp.get("phone")?.replace(/\D/g, "");
  if (!orderNumber || !phone)
    return fail("Order number and phone number are required");

  const order = await prisma.order.findUnique({
    where: { orderNumber },
    include: { items: true },
  });
  if (!order) return fail("Order not found", 404);

  const orderPhone = order.customerPhone.replace(/\D/g, "");
  const matches =
    orderPhone === phone ||
    orderPhone.endsWith(phone.slice(-10)) ||
    phone.endsWith(orderPhone.slice(-10));
  if (!matches) return fail("Order not found", 404);

  return ok({
    orderNumber: order.orderNumber,
    status: order.status,
    paymentStatus: order.paymentStatus,
    paymentMethod: order.paymentMethod,
    createdAt: order.createdAt,
    total: order.total,
    items: order.items.map((i) => ({
      name: i.name, size: i.size, color: i.color, image: i.image, quantity: i.quantity, price: i.price,
    })),
    shippingAddress: {
      name: order.customerName,
      phone: order.customerPhone,
      address: order.address,
      apartment: order.apartment,
      landmark: order.landmark,
      city: order.city,
      state: order.state,
      pinCode: order.pinCode,
    },
  });
}
