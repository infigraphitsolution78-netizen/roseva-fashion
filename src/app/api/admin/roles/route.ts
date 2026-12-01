import { prisma } from "@/lib/prisma";
import { adminRoute, ok, fail, logActivity, readJson } from "@/lib/admin-api";

export const GET = adminRoute("roles", async () => {
  return prisma.role.findMany({ include: { _count: { select: { users: true } } }, orderBy: { name: "asc" } });
});

export const POST = adminRoute("roles", async (req, session) => {
  const b = await readJson(req);
  const name = String(b.name ?? "").trim();
  if (!name) return fail("Name is required");
  const role = await prisma.role.create({
    data: { name, label: String(b.label ?? name), permissions: Array.isArray(b.permissions) ? b.permissions : [] },
  });
  void logActivity(session.adminId, "create", "role", role.id);
  return ok(role);
});
