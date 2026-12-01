import { prisma } from "@/lib/prisma";
import { adminRoute } from "@/lib/admin-api";

export const GET = adminRoute("reviews", async (req) => {
  const sp = req.nextUrl.searchParams;
  const status = sp.get("status");
  return prisma.review.findMany({
    where: status ? { status } : {},
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { product: { select: { name: true, slug: true } } },
  });
});
