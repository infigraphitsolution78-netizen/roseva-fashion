import { prisma } from "@/lib/prisma";
import { adminRoute, ok, fail, logActivity, readJson } from "@/lib/admin-api";
import { hashPassword } from "@/lib/auth";

export const GET = adminRoute("admins", async () => {
  return prisma.adminUser.findMany({
    orderBy: { createdAt: "asc" },
    select: { id: true, name: true, email: true, isActive: true, lastLoginAt: true, createdAt: true, role: { select: { name: true } } },
  });
});

export const POST = adminRoute("admins", async (req, session) => {
  const b = await readJson(req);
  const name = String(b.name ?? "").trim();
  const email = String(b.email ?? "").toLowerCase().trim();
  const password = String(b.password ?? "");
  const roleId = String(b.roleId ?? "");
  if (!name || !email || password.length < 8 || !roleId) return fail("Name, email, password (8+ chars) and role required");
  if (await prisma.adminUser.findUnique({ where: { email } })) return fail("Email already exists");
  const user = await prisma.adminUser.create({
    data: { name, email, passwordHash: await hashPassword(password), roleId },
  });
  void logActivity(session.adminId, "create", "admin", user.id);
  return ok({ id: user.id });
});
