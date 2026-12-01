import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { fail, ok } from "@/lib/api-utils";

const schema = z.object({
  productId: z.string().min(1),
  customerName: z.string().min(2),
  rating: z.number().int().min(1).max(5),
  title: z.string().max(120).optional().or(z.literal("")),
  comment: z.string().min(5).max(2000),
  images: z.array(z.string()).max(4).optional(),
});

export async function GET(req: Request) {
  const productId = new URL(req.url).searchParams.get("productId");
  if (!productId) return fail("productId required");
  const reviews = await prisma.review.findMany({
    where: { productId, status: "approved" },
    orderBy: { createdAt: "desc" },
  });
  return ok(reviews);
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid review");
  const product = await prisma.product.findUnique({ where: { id: parsed.data.productId } });
  if (!product) return fail("Product not found", 404);
  const review = await prisma.review.create({
    data: {
      productId: parsed.data.productId,
      customerName: parsed.data.customerName,
      rating: parsed.data.rating,
      title: parsed.data.title || null,
      comment: parsed.data.comment,
      images: parsed.data.images ?? undefined,
      status: "pending",
    },
  });
  return ok({ id: review.id, status: review.status });
}
