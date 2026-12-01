import { prisma } from "@/lib/prisma";
import { adminRoute, ok, fail, logActivity, readJson } from "@/lib/admin-api";

export const PUT = adminRoute("roles", async (req, session, ctx) => {
  const { id } = await ctx.params;
  const b = await readJson(req);
  const role = await prisma.role.update({
    where: { id },
    data: {
      ...(b.name !== undefined ? { name: String(b.name) } : {}),
      ...(b.label !== undefined ? { label: String(b.label) } : {}),
      ...(b.permissions !== undefined ? { permissions: Array.isArray(b.permissions) ? b.permissions : [] } : {}),
    },
  });
  void logActivity(session.adminId, "update", "role", id);
  return ok(role);
});

export const DELETE = adminRoute("roles", async (_req, session, ctx) => {
  const { id } = await ctx.params;
  const count = await prisma.adminUser.count({ where: { roleId: id } });
  if (count > 0) return fail(`Cannot delete: ${count} admin(s) use this role`);
  await prisma.role.delete({ where: { id } });
  void logActivity(session.adminId, "delete", "role", id);
  return ok({ deleted: true });
});
