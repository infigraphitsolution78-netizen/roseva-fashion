import { prisma } from "@/lib/prisma";
import { adminRoute } from "@/lib/admin-api";
import { formatINR } from "@/lib/utils";

export const GET = adminRoute("dashboard", async () => {
  const now = new Date();
  const dayStart = new Date(now); dayStart.setHours(0, 0, 0, 0);
  const weekStart = new Date(now); weekStart.setDate(now.getDate() - 7);
  const monthStart = new Date(now); monthStart.setMonth(now.getMonth() - 1);

  const [orders, products, customers, pendingOrders, statusCounts, lowStock, outOfStock, recentOrders, topProducts, dailySales] = await Promise.all([
    prisma.order.count(),
    prisma.product.count(),
    prisma.customer.count(),
    prisma.order.count({ where: { status: { in: ["pending", "confirmed", "processing"] } } }),
    prisma.order.groupBy({ by: ["status"], _count: true }),
    prisma.productVariant.count({ where: { stock: { gt: 0, lte: 5 } } }),
    prisma.productVariant.count({ where: { stock: { lte: 0 } } }),
    prisma.order.findMany({ orderBy: { createdAt: "desc" }, take: 8, include: { items: true } }),
    prisma.orderItem.groupBy({ by: ["productId"], _sum: { quantity: true }, orderBy: { _sum: { quantity: "desc" } }, take: 5 }),
    prisma.order.findMany({ where: { createdAt: { gte: monthStart }, status: { notIn: ["cancelled", "returned"] } }, select: { total: true, createdAt: true } }),
  ]);

  const revenue = (await prisma.order.aggregate({ _sum: { total: true }, where: { status: { notIn: ["cancelled", "returned"] } } }))._sum.total ?? 0;
  const revenueMonth = dailySales.reduce((s, o) => s + o.total, 0);
  const revenueWeek = (await prisma.order.aggregate({ _sum: { total: true }, where: { createdAt: { gte: weekStart }, status: { notIn: ["cancelled", "returned"] } } }))._sum.total ?? 0;
  const revenueDay = (await prisma.order.aggregate({ _sum: { total: true }, where: { createdAt: { gte: dayStart }, status: { notIn: ["cancelled", "returned"] } } }))._sum.total ?? 0;

  // daily sales buckets for last 14 days
  const buckets: { date: string; total: number; orders: number }[] = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(now); d.setDate(now.getDate() - i); d.setHours(0, 0, 0, 0);
    const next = new Date(d); next.setDate(d.getDate() + 1);
    const dayOrders = dailySales.filter((o) => o.createdAt >= d && o.createdAt < next);
    buckets.push({ date: d.toISOString().slice(5, 10), total: dayOrders.reduce((s, o) => s + o.total, 0), orders: dayOrders.length });
  }

  const topIds = topProducts.map((t) => t.productId).filter((x): x is string => !!x);
  const topItems = topIds.length ? await prisma.product.findMany({ where: { id: { in: topIds } }, select: { id: true, name: true } }) : [];
  const topMap = new Map(topItems.map((p) => [p.id, p.name]));

  const byStatus = Object.fromEntries(statusCounts.map((s) => [s.status, s._count]));

  return {
    stats: {
      orders, products, customers, revenue, revenueDay, revenueWeek, revenueMonth,
      pendingOrders, lowStock, outOfStock,
      completed: byStatus.delivered ?? 0, cancelled: (byStatus.cancelled ?? 0) + (byStatus.returned ?? 0),
    },
    dailySales: buckets,
    recentOrders: recentOrders.map((o) => ({
      id: o.id, orderNumber: o.orderNumber, status: o.status, total: o.total, paymentStatus: o.paymentStatus,
      createdAt: o.createdAt, customerName: o.customerName, itemCount: o.items.reduce((s, i) => s + i.quantity, 0),
    })),
    topProducts: topProducts.map((t) => ({ name: t.productId ? topMap.get(t.productId) ?? "Unknown" : "Unknown", sold: t._sum.quantity ?? 0 })),
  };
});
