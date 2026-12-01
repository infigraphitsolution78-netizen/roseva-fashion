import { prisma } from "@/lib/prisma";
import { adminRoute, ok, fail, logActivity, readJson } from "@/lib/admin-api";

export const PUT = adminRoute("reviews", async (req, session, ctx) => {
  const { id } = await ctx.params;
  const b = await readJson(req);
  if (b.status !== undefined && !["pending", "approved", "rejected", "hidden"].includes(String(b.status))) return fail("Invalid status");
  const review = await prisma.review.update({
    where: { id },
    data: {
      ...(b.status !== undefined ? { status: b.status as never } : {}),
      ...(b.isVerifiedPurchase !== undefined ? { isVerifiedPurchase: !!b.isVerifiedPurchase } : {}),
    },
  });
  // recompute product rating
  const agg = await prisma.review.aggregate({
    where: { productId: review.productId, status: "approved" },
    _avg: { rating: true }, _count: true,
  });
  await prisma.product.update({
    where: { id: review.productId },
    data: { ratingAvg: agg._avg.rating ?? 0, ratingCount: agg._count },
  });
  void logActivity(session.adminId, "moderate", "review", id, { status: review.status });
  return ok(review);
});

export const DELETE = adminRoute("reviews", async (_req, session, ctx) => {
  const { id } = await ctx.params;
  const review = await prisma.review.delete({ where: { id } });
  const agg = await prisma.review.aggregate({
    where: { productId: review.productId, status: "approved" },
    _avg: { rating: true }, _count: true,
  });
  await prisma.product.update({
    where: { id: review.productId },
    data: { ratingAvg: agg._avg.rating ?? 0, ratingCount: agg._count },
  });
  void logActivity(session.adminId, "delete", "review", id);
  return ok({ deleted: true });
});
