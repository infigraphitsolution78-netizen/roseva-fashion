import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { CategoryProductsClient } from "./category-products-client";

export default async function CategoryProductsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const category = await prisma.category.findUnique({
    where: { slug },
    include: { parent: { select: { name: true, slug: true } }, children: { where: { isActive: true }, orderBy: { sortOrder: "asc" }, select: { id: true, name: true, slug: true } } },
  });
  if (!category) notFound();

  const [total, published, draft, outOfStock] = await Promise.all([
    prisma.product.count({ where: { OR: [{ categoryId: category.id }, { subcategoryId: category.id }, ...(category.children.length ? [{ subcategoryId: { in: category.children.map((c) => c.id) } }] : [])] } }),
    prisma.product.count({ where: { status: "published", OR: [{ categoryId: category.id }, { subcategoryId: category.id }, ...(category.children.length ? [{ subcategoryId: { in: category.children.map((c) => c.id) } }] : [])] } }),
    prisma.product.count({ where: { status: "draft", OR: [{ categoryId: category.id }, { subcategoryId: category.id }, ...(category.children.length ? [{ subcategoryId: { in: category.children.map((c) => c.id) } }] : [])] } }),
    prisma.productVariant.count({ where: { stock: { lte: 0 }, product: { OR: [{ categoryId: category.id }, { subcategoryId: category.id }, ...(category.children.length ? [{ subcategoryId: { in: category.children.map((c) => c.id) } }] : [])] } } }),
  ]);

  return (
    <CategoryProductsClient
      category={{ id: category.id, name: category.name, slug: category.slug, image: category.image, parent: category.parent }}
      subcategories={category.children}
      stats={{ total, published, draft, outOfStock }}
    />
  );
}
