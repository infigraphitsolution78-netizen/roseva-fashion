import { prisma } from "@/lib/prisma";
import { adminRoute, ok, fail, logActivity, readJson } from "@/lib/admin-api";
import { hashPassword } from "@/lib/auth";

export const PUT = adminRoute("admins", async (req, session, ctx) => {
  const { id } = await ctx.params;
  const b = await readJson(req);
  const data: Record<string, unknown> = {};
  if (b.name !== undefined) data.name = b.name;
  if (b.roleId !== undefined) data.roleId = b.roleId;
  if (b.isActive !== undefined) data.isActive = !!b.isActive;
  if (b.password) {
    if (String(b.password).length < 8) return fail("Password must be 8+ characters");
    data.passwordHash = await hashPassword(String(b.password));
  }
  const user = await prisma.adminUser.update({ where: { id }, data });
  void logActivity(session.adminId, "update", "admin", id);
  return ok({ id: user.id });
});

export const DELETE = adminRoute("admins", async (_req, session, ctx) => {
  const { id } = await ctx.params;
  if (id === session.adminId) return fail("You cannot delete your own account");
  await prisma.adminUser.delete({ where: { id } });
  void logActivity(session.adminId, "delete", "admin", id);
  return ok({ deleted: true });
});
