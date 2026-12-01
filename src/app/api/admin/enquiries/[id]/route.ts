import { prisma } from "@/lib/prisma";
import { adminRoute, ok, readJson } from "@/lib/admin-api";

export const PUT = adminRoute("enquiries", async (req, _s, ctx) => {
  const { id } = await ctx.params;
  const b = await readJson(req);
  const e = await prisma.contactEnquiry.update({
    where: { id },
    data: { ...(b.isRead !== undefined ? { isRead: !!b.isRead } : {}) },
  });
  return ok(e);
});
