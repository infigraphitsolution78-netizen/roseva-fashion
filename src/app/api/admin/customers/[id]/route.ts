import { prisma } from "@/lib/prisma";
import { adminRoute, ok, fail } from "@/lib/admin-api";

export const GET = adminRoute("customers", async (_req, _s, ctx) => {
  const { id } = await ctx.params;
  const customer = await prisma.customer.findFirst({
    where: { OR: [{ id }, { phone: id }] },
    include: {
      addresses: true,
      orders: { orderBy: { createdAt: "desc" }, take: 20, include: { items: true } },
    },
  });
  if (!customer) return fail("Customer not found", 404);
  return customer;
});
