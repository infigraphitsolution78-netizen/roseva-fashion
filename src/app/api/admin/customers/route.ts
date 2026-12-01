import { prisma } from "@/lib/prisma";
import { adminRoute } from "@/lib/admin-api";

export const GET = adminRoute("customers", async (req) => {
  const sp = req.nextUrl.searchParams;
  const q = sp.get("q") ?? "";
  const page = Math.max(1, Number(sp.get("page")) || 1);
  const limit = Math.min(100, Number(sp.get("limit")) || 20);
  const where = q ? { OR: [
    { name: { contains: q, mode: "insensitive" as const } },
    { phone: { contains: q } },
    { email: { contains: q, mode: "insensitive" as const } },
  ] } : {};
  const [customers, total] = await Promise.all([
    prisma.customer.findMany({
      where, orderBy: { createdAt: "desc" }, skip: (page - 1) * limit, take: limit,
      include: { _count: { select: { orders: true } }, orders: { select: { total: true, status: true } } },
    }),
    prisma.customer.count({ where }),
  ]);
  return {
    customers: customers.map((c) => ({
      id: c.id, name: c.name, phone: c.phone, email: c.email, createdAt: c.createdAt,
      orderCount: c._count.orders,
      totalSpent: c.orders.filter((o) => o.status !== "cancelled" && o.status !== "returned").reduce((s, o) => s + o.total, 0),
    })),
    total, page, pages: Math.ceil(total / limit) || 1,
  };
});
