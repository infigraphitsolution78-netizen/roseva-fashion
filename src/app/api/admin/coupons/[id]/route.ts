import { prisma } from "@/lib/prisma";
import { adminRoute, ok, fail, logActivity, readJson } from "@/lib/admin-api";

export const PUT = adminRoute("coupons", async (req, session, ctx) => {
  const { id } = await ctx.params;
  const b = await readJson(req);
  const data: Record<string, unknown> = {};
  if (b.value !== undefined) data.value = Math.round(Number(b.value)) || 0;
  if (b.minOrderValue !== undefined) data.minOrderValue = Math.round(Number(b.minOrderValue)) || 0;
  if (b.maxDiscount !== undefined) data.maxDiscount = b.maxDiscount === "" ? null : Number(b.maxDiscount);
  if (b.usageLimit !== undefined) data.usageLimit = b.usageLimit === "" ? null : Number(b.usageLimit);
  if (b.startsAt !== undefined) data.startsAt = b.startsAt ? new Date(String(b.startsAt)) : null;
  if (b.expiresAt !== undefined) data.expiresAt = b.expiresAt ? new Date(String(b.expiresAt)) : null;
  if (b.isActive !== undefined) data.isActive = !!b.isActive;
  const coupon = await prisma.coupon.update({ where: { id }, data });
  void logActivity(session.adminId, "update", "coupon", id);
  return ok(coupon);
});

export const DELETE = adminRoute("coupons", async (_req, session, ctx) => {
  const { id } = await ctx.params;
  await prisma.coupon.delete({ where: { id } });
  void logActivity(session.adminId, "delete", "coupon", id);
  return ok({ deleted: true });
});
