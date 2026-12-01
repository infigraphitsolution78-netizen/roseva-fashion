import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyPassword, setSessionCookie, logActivity } from "@/lib/auth";
import { ok, fail, readJson } from "@/lib/api-utils";

// Simple in-memory rate limit: 5 attempts / 10 min per IP
const hits = new Map<string, { count: number; resetAt: number }>();
function rateLimited(ip: string) {
  const now = Date.now();
  const h = hits.get(ip);
  if (!h || h.resetAt < now) { hits.set(ip, { count: 1, resetAt: now + 10 * 60 * 1000 }); return false; }
  h.count++;
  return h.count > 5;
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (rateLimited(ip)) return fail("Too many attempts. Try again later.", 429);

  const body = await readJson(req);
  const email = String(body?.email ?? "").toLowerCase().trim();
  const password = String(body?.password ?? "");
  if (!email || !password) return fail("Email and password are required", 400);

  const user = await prisma.adminUser.findUnique({ where: { email }, include: { role: true } });
  if (!user || !user.isActive || !(await verifyPassword(password, user.passwordHash))) {
    return fail("Invalid credentials", 401);
  }

  await setSessionCookie({
    adminId: user.id, email: user.email, name: user.name,
    role: user.role.name, permissions: (user.role.permissions as string[]) ?? [],
  });
  await prisma.adminUser.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  void logActivity(user.id, "login", "admin", user.id);
  return ok({ name: user.name, role: user.role.name });
}
