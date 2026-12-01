import { prisma } from "@/lib/prisma";
import { adminRoute, ok, logActivity } from "@/lib/admin-api";

export const DELETE = adminRoute("redirects", async (_req, session, ctx) => {
  const { id } = await ctx.params;
  await prisma.redirect.delete({ where: { id } });
  void logActivity(session.adminId, "delete", "redirect", id);
  return ok({ deleted: true });
});
