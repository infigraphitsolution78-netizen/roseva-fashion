import { prisma } from "@/lib/prisma";
import { ok } from "@/lib/api-utils";

export async function GET() {
  const categories = await prisma.category.findMany({
    where: { isActive: true, parentId: null },
    orderBy: { sortOrder: "asc" },
    include: {
      children: {
        where: { isActive: true },
        orderBy: { sortOrder: "asc" },
      },
    },
  });
  return ok(categories);
}
