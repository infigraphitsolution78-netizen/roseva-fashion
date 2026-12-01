import { prisma } from "@/lib/prisma";
import { adminRoute, ok } from "@/lib/admin-api";

export const DELETE = adminRoute("subscribers", async (_req, _s, ctx) => {
  const { id } = await ctx.params;
  await prisma.newsletterSubscriber.delete({ where: { id } });
  return ok({ deleted: true });
});
