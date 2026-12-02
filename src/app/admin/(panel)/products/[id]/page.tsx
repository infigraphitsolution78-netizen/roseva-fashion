import { ProductForm } from "@/components/admin/product-form";
export default async function EditProductPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ from?: string }> }) {
  const { id } = await params;
  const { from } = await searchParams;
  return (
    <div>
      <h1 className="mb-5 font-heading text-2xl text-ink">Edit Product</h1>
      <ProductForm productId={id} redirectTo={from ? `/admin/products/category/${from}` : undefined} />
    </div>
  );
}
