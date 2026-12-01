import { prisma } from "@/lib/prisma";
import { adminRoute, ok, fail, logActivity, readJson } from "@/lib/admin-api";

export const GET = adminRoute("sizeguides", async () => {
  return prisma.sizeGuide.findMany({ orderBy: { createdAt: "asc" } });
});

export const POST = adminRoute("sizeguides", async (req, session) => {
  const b = await readJson(req);
  const name = String(b.name ?? "").trim();
  if (!name) return fail("Name is required");
  const guide = await prisma.sizeGuide.create({
    data: {
      name,
      category: b.category ? String(b.category) : null,
      rows: Array.isArray(b.rows) ? b.rows : [],
      isDefault: !!b.isDefault,
      isActive: b.isActive !== false,
    },
  });
  void logActivity(session.adminId, "create", "sizeguide", guide.id);
  return ok(guide);
});
