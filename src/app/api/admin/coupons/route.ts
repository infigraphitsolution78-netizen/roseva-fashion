import { prisma } from "@/lib/prisma";
import { adminRoute, ok, fail, logActivity, readJson } from "@/lib/admin-api";

export const GET = adminRoute("coupons", async () => {
  return prisma.coupon.findMany({ orderBy: { createdAt: "desc" } });
});

export const POST = adminRoute("coupons", async (req, session) => {
  const b = await readJson(req);
  const code = String(b.code ?? "").trim().toUpperCase();
  if (!code) return fail("Code is required");
  if (await prisma.coupon.findUnique({ where: { code } })) return fail("Code already exists");
  const type = ["percent","fixed","free_shipping"].includes(String(b.type)) ? String(b.type) : "percent";
  const coupon = await prisma.coupon.create({
    data: {
      code, type,
      value: Number(b.value) || 0,
      minOrderValue: b.minOrderValue != null ? Math.round(Number(b.minOrderValue)) : 0,
      maxDiscount: b.maxDiscount != null ? Number(b.maxDiscount) : null,
      usageLimit: b.usageLimit != null ? Number(b.usageLimit) : null,
      usedCount: 0,
      startsAt: b.startsAt ? new Date(String(b.startsAt)) : null,
      expiresAt: b.expiresAt ? new Date(String(b.expiresAt)) : null,
      isActive: b.isActive !== false,
      categoryIds: Array.isArray(b.categoryIds) ? b.categoryIds : undefined,
      productIds: Array.isArray(b.productIds) ? b.productIds : undefined,
    },
  });
  void logActivity(session.adminId, "create", "coupon", coupon.id);
  return ok(coupon);
});
