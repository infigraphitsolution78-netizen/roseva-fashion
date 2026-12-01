import { prisma } from "@/lib/prisma";
import { adminRoute, ok, fail, logActivity, readJson } from "@/lib/admin-api";

export const GET = adminRoute("redirects", async () => {
  return prisma.redirect.findMany({ orderBy: { createdAt: "desc" } });
});

export const POST = adminRoute("redirects", async (req, session) => {
  const b = await readJson(req);
  const fromPath = String(b.fromPath ?? b.from ?? "").trim();
  const toPath = String(b.toPath ?? b.to ?? "").trim();
  if (!fromPath || !toPath) return fail("From and to paths are required");
  const r = await prisma.redirect.upsert({
    where: { fromPath },
    update: { toPath, isActive: true },
    create: { fromPath, toPath },
  });
  void logActivity(session.adminId, "create", "redirect", r.id);
  return ok(r);
});
