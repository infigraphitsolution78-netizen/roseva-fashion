import { prisma } from "@/lib/prisma";
import { adminRoute } from "@/lib/admin-api";

export const GET = adminRoute("orders", async (req) => {
  const sp = req.nextUrl.searchParams;
  const status = sp.get("status");
  const q = sp.get("q") ?? "";
  const page = Math.max(1, Number(sp.get("page")) || 1);
  const limit = Math.min(100, Number(sp.get("limit")) || 20);
  const where = {
    ...(status ? { status } : {}),
    ...(q ? { OR: [
      { orderNumber: { contains: q, mode: "insensitive" as const } },
      { customerName: { contains: q, mode: "insensitive" as const } },
      { customerPhone: { contains: q } },
    ] } : {}),
  };
  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where, orderBy: { createdAt: "desc" }, skip: (page - 1) * limit, take: limit,
      include: { items: { include: { product: { select: { name: true } } } } },
    }),
    prisma.order.count({ where }),
  ]);
  return { orders, total, page, pages: Math.ceil(total / limit) || 1 };
});
