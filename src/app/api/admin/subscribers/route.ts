import { prisma } from "@/lib/prisma";
import { adminRoute, ok } from "@/lib/admin-api";

export const GET = adminRoute("subscribers", async (req) => {
  const sp = req.nextUrl.searchParams;
  const q = sp.get("q") ?? "";
  return prisma.newsletterSubscriber.findMany({
    where: q ? { email: { contains: q, mode: "insensitive" } } : {},
    orderBy: { createdAt: "desc" }, take: 500,
  });
});

export const DELETE = adminRoute("subscribers", async (_req, _s, ctx) => {
  const { id } = await ctx.params;
  await prisma.newsletterSubscriber.delete({ where: { id } });
  return ok({ deleted: true });
});
