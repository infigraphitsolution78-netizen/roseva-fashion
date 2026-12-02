import { prisma } from "@/lib/prisma";
import { adminRoute, ok, fail, logActivity, readJson } from "@/lib/admin-api";

// Bulk product actions: publish | draft | archive | stock | category | delete
export const POST = adminRoute("products", async (req, session) => {
  const b = await readJson(req);
  const ids = Array.isArray(b.ids) ? (b.ids as unknown[]).map(String).filter(Boolean) : [];
  const action = String(b.action ?? "");
  if (!ids.length) return fail("No products selected");
  if (ids.length > 200) return fail("Too many products (max 200)");

  switch (action) {
    case "publish":
    case "draft":
    case "archive": {
      const status = action === "publish" ? "published" : action === "draft" ? "draft" : "archived";
      const r = await prisma.product.updateMany({ where: { id: { in: ids } }, data: { status } });
      void logActivity(session.adminId, "bulk", "product", undefined, { action, count: r.count });
      return ok({ updated: r.count });
    }
    case "stock": {
      const value = Math.max(0, Number(b.value) || 0);
      const r = await prisma.productVariant.updateMany({ where: { productId: { in: ids } }, data: { stock: value } });
      void logActivity(session.adminId, "bulk", "product", undefined, { action: "stock", value, variants: r.count });
      return ok({ updated: r.count });
    }
    case "category": {
      const categoryId = b.categoryId ? String(b.categoryId) : null;
      const subcategoryId = b.subcategoryId ? String(b.subcategoryId) : null;
      const r = await prisma.product.updateMany({
        where: { id: { in: ids } },
        data: {
          categoryId: categoryId ?? null,
          subcategoryId: subcategoryId ?? null,
        },
      });
      void logActivity(session.adminId, "bulk", "product", undefined, { action: "category", count: r.count });
      return ok({ updated: r.count });
    }
    case "delete": {
      // Delete children first (images, variants, collection links, reviews)
      await prisma.productImage.deleteMany({ where: { productId: { in: ids } } });
      await prisma.productVariant.deleteMany({ where: { productId: { in: ids } } });
      await prisma.collectionProduct.deleteMany({ where: { productId: { in: ids } } });
      await prisma.review.deleteMany({ where: { productId: { in: ids } } });
      const r = await prisma.product.deleteMany({ where: { id: { in: ids } } });
      void logActivity(session.adminId, "bulk", "product", undefined, { action: "delete", count: r.count });
      return ok({ deleted: r.count });
    }
    default:
      return fail("Unknown action");
  }
});
