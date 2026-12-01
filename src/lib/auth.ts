import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";

const COOKIE_NAME = "roseva_admin";
const authSecret = process.env.AUTH_SECRET;
if (process.env.NODE_ENV === "production" && !authSecret) {
  throw new Error("AUTH_SECRET must be set in production");
}
const secret = new TextEncoder().encode(authSecret || "dev-secret-change-me");

export interface AdminSession {
  adminId: string;
  email: string;
  name: string;
  role: string;
  permissions: string[];
}

export async function hashPassword(pw: string) {
  return bcrypt.hash(pw, 10);
}

export async function verifyPassword(pw: string, hash: string) {
  return bcrypt.compare(pw, hash);
}

export async function createSessionToken(session: AdminSession) {
  return new SignJWT({ ...session })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret);
}

export async function setSessionCookie(session: AdminSession) {
  const token = await createSessionToken(session);
  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret);
    return payload as unknown as AdminSession;
  } catch {
    return null;
  }
}

// Server-side guard for admin API routes / server components
export async function requireAdmin(permission?: string) {
  const session = await getAdminSession();
  if (!session) return { session: null, error: "Unauthorized", status: 401 as const };
  if (permission && !hasPermission(session, permission)) {
    return { session: null, error: "Forbidden", status: 403 as const };
  }
  return { session, error: null, status: 200 as const };
}

export function hasPermission(session: AdminSession, permission: string): boolean {
  if (session.role === "super-admin" || session.permissions.includes("*")) return true;
  return session.permissions.includes(permission);
}

export async function logActivity(
  adminId: string | null,
  action: string,
  entity?: string,
  entityId?: string,
  meta?: unknown
) {
  try {
    await prisma.activityLog.create({
      data: {
        adminId,
        action,
        entity,
        entityId,
        meta: meta === undefined ? undefined : (meta as object),
      },
    });
  } catch {
    // never break requests for logging
  }
}
