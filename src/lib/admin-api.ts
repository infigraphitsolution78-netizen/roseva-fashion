import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, logActivity, type AdminSession } from "./auth";
import { ok, fail } from "./api-utils";
import { revalidateStorefront } from "./revalidate";

// Wrap an admin API handler with auth + permission + error handling.
// Usage: export const GET = adminRoute("products", async (req, session, ctx) => {...})
export function adminRoute(
  permission: string,
  handler: (
    req: NextRequest,
    session: AdminSession,
    ctx: { params: Promise<Record<string, string>> }
  ) => Promise<NextResponse | unknown>
) {
  return async (req: NextRequest, ctx: { params: Promise<Record<string, string>> }) => {
    const { session, error, status } = await requireAdmin(permission);
    if (!session) return fail(error ?? "Unauthorized", status);
    try {
      const result = await handler(req, session, ctx);
      if (req.method !== "GET") revalidateStorefront();
      if (result instanceof NextResponse) return result;
      return ok(result ?? { success: true });
    } catch (e) {
      console.error(`[admin:${permission}]`, e);
      return fail(e instanceof Error ? e.message : "Server error", 500);
    }
  };
}

export { ok, fail };
export { logActivity };

export async function readJson(req: NextRequest): Promise<Record<string, unknown>> {
  try {
    const body = await req.json();
    return body && typeof body === "object" ? body : {};
  } catch {
    return {};
  }
}
