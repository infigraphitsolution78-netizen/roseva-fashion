import { prisma } from "@/lib/prisma";
import { adminRoute } from "@/lib/admin-api";

export const GET = adminRoute("logs", async (req) => {
  const sp = req.nextUrl.searchParams;
  const page = Math.max(1, Number(sp.get("page")) || 1);
  const limit = Math.min(100, Number(sp.get("limit")) || 50);
  const [logs, total] = await Promise.all([
    prisma.activityLog.findMany({
      orderBy: { createdAt: "desc" }, skip: (page - 1) * limit, take: limit,
      include: { admin: { select: { name: true, email: true } } },
    }),
    prisma.activityLog.count(),
  ]);
  return { logs, total, page, pages: Math.ceil(total / limit) || 1 };
});
