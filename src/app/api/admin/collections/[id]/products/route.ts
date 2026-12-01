import { prisma } from "@/lib/prisma";
import { adminRoute, ok, fail, logActivity, readJson } from "@/lib/admin-api";

export const POST = adminRoute("collections", async (req, session, ctx) => {
  const { id } = await ctx.params;
  const b = await readJson(req);
  const productId = String(b.productId ?? "");
  if (!productId) return fail("productId required");
  await prisma.collectionProduct.upsert({
    where: { collectionId_productId: { collectionId: id, productId } },
    update: {}, create: { collectionId: id, productId },
  });
  void logActivity(session.adminId, "assign", "collection", id, { productId });
  return ok({ added: true });
});

export const DELETE = adminRoute("collections", async (req, session, ctx) => {
  const { id } = await ctx.params;
  const b = await readJson(req);
  const productId = String(b.productId ?? "");
  await prisma.collectionProduct.deleteMany({ where: { collectionId: id, productId } });
  void logActivity(session.adminId, "unassign", "collection", id, { productId });
  return ok({ removed: true });
});
