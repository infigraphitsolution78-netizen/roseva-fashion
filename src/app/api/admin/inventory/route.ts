import { prisma } from "@/lib/prisma";
import { adminRoute, ok, fail, logActivity, readJson } from "@/lib/admin-api";

export const GET = adminRoute("inventory", async (req) => {
  const sp = req.nextUrl.searchParams;
  const stockFilter = sp.get("stock"); // low | out | all
  const variants = await prisma.productVariant.findMany({
    where: {
      ...(stockFilter === "low" ? { stock: { gt: 0, lte: 5 } } : stockFilter === "out" ? { stock: { lte: 0 } } : {}),
    },
    include: { product: { select: { id: true, name: true, sku: true, images: { take: 1 } } } },
    orderBy: [{ stock: "asc" }, { product: { name: "asc" } }],
    take: 500,
  });
  return variants.map((v) => ({
    id: v.id, size: v.size, color: v.color, sku: v.sku, stock: v.stock, price: v.price, isActive: v.isActive,
    productId: v.product.id, productName: v.product.name, productSku: v.product.sku, image: v.product.images[0]?.url ?? null,
  }));
});

export const PATCH = adminRoute("inventory", async (req, session) => {
  const b = await readJson(req);
  const id = String(b.id ?? "");
  if (!id) return fail("id required");
  const data: Record<string, unknown> = {};
  if (b.stock !== undefined) data.stock = Math.max(0, Number(b.stock) || 0);
  if (b.isActive !== undefined) data.isActive = !!b.isActive;
  if (b.price !== undefined) data.price = b.price === null || b.price === "" ? null : Number(b.price);
  const v = await prisma.productVariant.update({ where: { id }, data });
  void logActivity(session.adminId, "inventory", "variant", id, { stock: v.stock });
  return ok(v);
});
