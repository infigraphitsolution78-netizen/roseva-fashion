import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ok, fail } from "@/lib/api-utils";

const getSchema = z.object({ guestId: z.string().min(1) });
const syncSchema = z.object({
  guestId: z.string().min(1),
  items: z.array(z.string()),
});

export async function GET(req: Request) {
  const guestId = new URL(req.url).searchParams.get("guestId");
  const parsed = getSchema.safeParse({ guestId });
  if (!parsed.success) return fail("guestId required");
  const rows = await prisma.wishlist.findMany({
    where: { guestId: parsed.data.guestId },
    include: {
      product: {
        select: {
          id: true, name: true, slug: true, price: true, mrp: true, status: true,
          images: { take: 1, orderBy: { sortOrder: "asc" }, select: { url: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
  return ok(rows.map((r) => r.product).filter((p) => p.status === "published"));
}

// Sync a guest's wishlist id list to the DB (replace strategy)
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = syncSchema.safeParse(body);
  if (!parsed.success) return fail("Invalid payload");
  const { guestId, items } = parsed.data;
  await prisma.$transaction([
    prisma.wishlist.deleteMany({ where: { guestId } }),
    ...items.map((productId) =>
      prisma.wishlist.create({ data: { guestId, productId } })
    ),
  ]);
  return ok({ synced: items.length });
}
