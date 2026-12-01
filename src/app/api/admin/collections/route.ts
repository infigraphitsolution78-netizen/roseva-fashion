import { prisma } from "@/lib/prisma";
import { adminRoute, ok, fail, logActivity, readJson } from "@/lib/admin-api";

export const GET = adminRoute("collections", async () => {
  return prisma.collection.findMany({
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { products: true } } },
  });
});

export const POST = adminRoute("collections", async (req, session) => {
  const b = await readJson(req);
  const name = String(b.name ?? "").trim();
  if (!name) return fail("Name is required");
  let slug = String(b.slug ?? name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  if (!slug) slug = `collection-${Date.now()}`;
  if (await prisma.collection.findUnique({ where: { slug } })) return fail("Slug already exists");
  const col = await prisma.collection.create({
    data: {
      name, slug,
      description: b.description ? String(b.description) : null,
      image: b.image ? String(b.image) : null,
      sortOrder: Number(b.sortOrder) || 0,
      isActive: b.isActive !== false,
      type: b.type === "rule" ? "rule" : "manual",
      rule: b.rule ?? undefined,
    },
  });
  void logActivity(session.adminId, "create", "collection", col.id);
  return ok(col);
});
