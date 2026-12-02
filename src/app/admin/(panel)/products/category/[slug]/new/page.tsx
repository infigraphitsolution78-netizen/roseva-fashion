import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { ProductForm } from "@/components/admin/product-form";

export default async function NewCategoryProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const category = await prisma.category.findUnique({ where: { slug }, select: { id: true, name: true } });
  if (!category) notFound();
  return (
    <ProductForm
      defaultCategoryId={category.id}
      redirectTo={`/admin/products/category/${slug}`}
    />
  );
}
