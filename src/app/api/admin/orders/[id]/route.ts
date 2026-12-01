import { prisma } from "@/lib/prisma";
import { adminRoute, ok, fail, logActivity, readJson } from "@/lib/admin-api";

const STATUSES = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled", "returned"];

export const GET = adminRoute("orders", async (_req, _s, ctx) => {
  const { id } = await ctx.params;
  const order = await prisma.order.findFirst({
    where: { OR: [{ id }, { orderNumber: id }] },
    include: { items: { include: { product: { select: { name: true, slug: true } } } } },
  });
  if (!order) return fail("Order not found", 404);
  return order;
});

export const PUT = adminRoute("orders", async (req, session, ctx) => {
  const { id } = await ctx.params;
  const b = await readJson(req);
  const data: Record<string, unknown> = {};
  if (b.status !== undefined) {
    if (!STATUSES.includes(String(b.status))) return fail("Invalid status");
    data.status = b.status;
  }
  if (b.paymentStatus !== undefined) data.paymentStatus = b.paymentStatus;
  if (b.notes !== undefined) data.notes = b.notes || null;
  const order = await prisma.order.update({ where: { id }, data });
  void logActivity(session.adminId, "update", "order", id, { status: order.status });
  return ok(order);
});
