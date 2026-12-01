import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ok, fail } from "@/lib/api-utils";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const orderNumber = sp.get("orderNumber")?.trim();
  const phone = sp.get("phone")?.replace(/\D/g, "");
  if (!orderNumber || !phone) return fail("Order number and phone are required");

  const order = await prisma.order.findFirst({
    where: {
      OR: [{ orderNumber }, { id: orderNumber }],
      customerPhone: { endsWith: phone.slice(-10) },
    },
    include: { items: { include: { product: { select: { name: true, images: { take: 1, orderBy: { sortOrder: "asc" } } } } } } },
  });
  if (!order) return fail("Order not found. Check your order number and phone.", 404);

  return ok({
    orderNumber: order.orderNumber, status: order.status, paymentStatus: order.paymentStatus,
    paymentMethod: order.paymentMethod, createdAt: order.createdAt, total: order.total,
    items: order.items.map((i) => ({
      name: i.product?.name ?? i.name, size: i.size, color: i.color,
      image: i.image ?? i.product?.images[0]?.url ?? null,
      quantity: i.quantity, price: i.price,
    })),
    shippingAddress: {
      name: order.customerName, phone: order.customerPhone,
      address: order.address, apartment: order.apartment, landmark: order.landmark,
      city: order.city, state: order.state, pinCode: order.pinCode,
    },
  });
}
