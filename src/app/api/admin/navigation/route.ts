import { prisma } from "@/lib/prisma";
import { adminRoute, ok, logActivity, readJson } from "@/lib/admin-api";

export const GET = adminRoute("navigation", async () => {
  return prisma.navigationItem.findMany({ orderBy: [{ location: "asc" }, { sortOrder: "asc" }] });
});

export const POST = adminRoute("navigation", async (req, session) => {
  const b = await readJson(req);
  const item = await prisma.navigationItem.create({
    data: {
      label: String(b.label ?? ""),
      url: String(b.url ?? "#"),
      location: String(b.location ?? "header"),
      parentId: b.parentId ? String(b.parentId) : null,
      image: b.image ? String(b.image) : null,
      sortOrder: Number(b.sortOrder) || 0,
      isActive: b.isActive !== false,
    },
  });
  void logActivity(session.adminId, "create", "navigation", item.id);
  return ok(item);
});
