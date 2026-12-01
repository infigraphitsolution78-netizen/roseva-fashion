"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, qs, useToast, Button, Field, Input, Textarea, Select, Checkbox, Spinner } from "./ui";
import { ImageField } from "./image-field";

interface Category { id: string; name: string; slug: string; parentId: string | null }
interface Collection { id: string; name: string }

interface ImageRow { url: string; alt?: string; colorName?: string; isPrimary?: boolean; sortOrder?: number }
interface VariantRow { id?: string; size?: string | null; color?: string | null; sku?: string | null; price?: number | null; stock?: number; isActive?: boolean; imageUrl?: string | null }

const SIZES = ["XS", "S", "M", "L", "XL", "XXL", "3XL"];

export function ProductForm({ productId }: { productId?: string }) {
  const router = useRouter();
  const toast = useToast();
  const [loading, setLoading] = useState(!!productId);
  const [saving, setSaving] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [form, setForm] = useState<Record<string, unknown>>({
    name: "", slug: "", sku: "", brand: "ROSÉVA", price: "", mrp: "", costPrice: "",
    categoryId: "", subcategoryId: "", status: "draft",
    shortDescription: "", description: "",
    fabric: "", material: "", pattern: "", fit: "", neckType: "", sleeveType: "",
    occasion: "", washCare: "", modelDetails: "", weight: "", dimensions: "", hsnCode: "", gstRate: "",
    isFeatured: false, isTrending: false, isBestSeller: false, isNewArrival: false, isOnSale: false,
    seoTitle: "", seoDescription: "",
    colors: "", tags: "",
  });
  const [images, setImages] = useState<ImageRow[]>([]);
  const [variants, setVariants] = useState<VariantRow[]>([]);
  const [collectionIds, setCollectionIds] = useState<string[]>([]);

  const set = (k: string, v: unknown) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    api<Category[]>("/api/admin/categories").then(setCategories).catch(() => {});
    api<Collection[]>("/api/admin/collections").then(setCollections).catch(() => {});
    if (productId) {
      api<Record<string, unknown> & { images: ImageRow[]; variants: VariantRow[]; collections: { collection: Collection }[] }>(`/api/admin/products/${productId}`)
        .then((p) => {
          const f: Record<string, unknown> = { ...p };
          for (const k of ["price","mrp","costPrice","weight","gstRate"]) if (f[k] != null) f[k] = String(f[k]);
          if (Array.isArray(p.colors)) f.colors = (p.colors as { name: string }[]).map((c) => c.name).join(", ");
          if (Array.isArray(p.tags)) f.tags = (p.tags as string[]).join(", ");
          setForm(f);
          setImages(p.images ?? []);
          setVariants(p.variants ?? []);
          setCollectionIds((p.collections ?? []).map((c) => c.collection.id));
        })
        .catch((e) => toast(e.message, "error"))
        .finally(() => setLoading(false));
    }
  }, [productId]);

  const parents = categories.filter((c) => !c.parentId);
  const subs = categories.filter((c) => c.parentId === form.categoryId);

  const parseColors = () => {
    const raw = String(form.colors ?? "").trim();
    if (!raw) return undefined;
    return raw.split(",").map((s) => s.trim()).filter(Boolean).map((name) => ({ name }));
  };
  const parseTags = () => {
    const raw = String(form.tags ?? "").trim();
    return raw ? raw.split(",").map((s) => s.trim()).filter(Boolean) : undefined;
  };

  const save = async () => {
    if (!String(form.name ?? "").trim()) { toast("Product name is required", "error"); return; }
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        ...form, collectionIds, colors: parseColors(), tags: parseTags(),
        images: images.map((im, i) => ({ ...im, sortOrder: i, isPrimary: i === 0 })),
        variants: variants.map((v) => ({ ...v, price: v.price ?? null })),
      };
      const method = productId ? "PUT" : "POST";
      const url = productId ? `/api/admin/products/${productId}` : "/api/admin/products";
      await api<{ id: string }>(url, { method, json: payload });
      toast(productId ? "Product updated" : "Product created");
      router.push("/admin/products");
    } catch (e) { toast(e instanceof Error ? e.message : "Save failed", "error"); }
    finally { setSaving(false); }
  };

  if (loading) return <div className="flex justify-center py-20"><Spinner /></div>;

  const text = (k: string, label: string, opts?: { textarea?: boolean; hint?: string }) => (
    <Field label={label} hint={opts?.hint}>
      {opts?.textarea
        ? <Textarea rows={4} value={String(form[k] ?? "")} onChange={(e) => set(k, e.target.value)} />
        : <Input value={String(form[k] ?? "")} onChange={(e) => set(k, e.target.value)} />}
    </Field>
  );

  return (
    <div className="max-w-5xl space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        {text("name", "Product Name *")}
        {text("slug", "URL Slug", { hint: "Auto-generated if empty" })}
        {text("sku", "SKU")}
        {text("brand", "Brand")}
        <Field label="Category">
          <Select value={String(form.categoryId ?? "")} onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value, subcategoryId: "" }))}>
            <option value="">None</option>
            {parents.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        </Field>
        <Field label="Subcategory">
          <Select value={String(form.subcategoryId ?? "")} onChange={(e) => set("subcategoryId", e.target.value)} disabled={!subs.length}>
            <option value="">None</option>
            {subs.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        </Field>
        <Field label="Status">
          <Select value={String(form.status)} onChange={(e) => set("status", e.target.value)}>
            <option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option>
          </Select>
        </Field>
        {text("price", "Selling Price (₹) *")}
        {text("mrp", "MRP (₹) *")}
        {text("costPrice", "Cost Price (₹)")}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {text("shortDescription", "Short Description", { textarea: true })}
        {text("description", "Full Description", { textarea: true })}
      </div>

      {/* Variants info fields */}
      <div className="rounded-xl border border-black/5 bg-white p-5">
        <h3 className="font-heading text-lg text-ink">Product Details</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {text("fabric", "Fabric")}{text("material", "Material")}{text("pattern", "Pattern")}
          {text("fit", "Fit")}{text("neckType", "Neck Type")}{text("sleeveType", "Sleeve Type")}
          {text("occasion", "Occasion")}{text("washCare", "Wash Care")}{text("modelDetails", "Model Details")}
          {text("weight", "Weight (kg)")}{text("dimensions", "Dimensions")}{text("hsnCode", "HSN Code")}
          {text("gstRate", "GST Rate (%)")}
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {text("colors", "Colours (comma separated)", { hint: "e.g. Maroon, Ivory, Black" })}
          {text("tags", "Tags (comma separated)")}
        </div>
      </div>

      {/* Flags */}
      <div className="rounded-xl border border-black/5 bg-white p-5">
        <h3 className="font-heading text-lg text-ink">Visibility</h3>
        <div className="mt-3 flex flex-wrap gap-5">
          {[["isFeatured", "Featured"], ["isTrending", "Trending"], ["isBestSeller", "Best Seller"], ["isNewArrival", "New Arrival"], ["isOnSale", "On Sale"]].map(([k, label]) => (
            <Checkbox key={k} label={label} checked={!!form[k]} onChange={(e) => set(k, e.target.checked)} />
          ))}
        </div>
      </div>

      {/* Images */}
      <div className="rounded-xl border border-black/5 bg-white p-5">
        <h3 className="font-heading text-lg text-ink">Images</h3>
        <p className="mt-1 text-xs text-ink-soft">First image is the primary image. Reorder by editing sort order below.</p>
        <div className="mt-4 space-y-3">
          {images.map((im, i) => (
            <div key={i} className="flex items-center gap-3 rounded-lg border border-black/5 p-3">
              <span className="w-6 text-xs text-ink-soft">{i + 1}</span>
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-md bg-black/[0.03]">
                <img src={im.url} alt="" className="h-full w-full object-cover" />
              </div>
              <div className="min-w-0 flex-1">
                <Input value={im.url} onChange={(e) => setImages(images.map((x, j) => j === i ? { ...x, url: e.target.value } : x))} className="h-9 text-xs" />
                <div className="mt-1.5 flex gap-2">
                  <Input value={im.alt ?? ""} placeholder="Alt text" onChange={(e) => setImages(images.map((x, j) => j === i ? { ...x, alt: e.target.value } : x))} className="h-8 text-xs" />
                  <Input value={im.colorName ?? ""} placeholder="Color name" onChange={(e) => setImages(images.map((x, j) => j === i ? { ...x, colorName: e.target.value || undefined } : x))} className="h-8 w-32 text-xs" />
                </div>
              </div>
              <button onClick={() => setImages(images.filter((_, j) => j !== i))} className="p-1.5 text-ink-soft hover:text-red-600">✕</button>
            </div>
          ))}
          <ImageField label="Add image URL or upload" value="" onChange={(url) => url && setImages([...images, { url }])} folder="products" />
        </div>
      </div>

      {/* Variants */}
      <div className="rounded-xl border border-black/5 bg-white p-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-heading text-lg text-ink">Size / Colour Variants</h3>
            <p className="mt-1 text-xs text-ink-soft">Leave empty for a simple product. Each row = one purchasable variant.</p>
          </div>
          <Button variant="outline" onClick={() => setVariants([...variants, { size: "", color: "", stock: 0, price: null }])}>+ Add Variant</Button>
        </div>
        {variants.length > 0 && (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead><tr className="border-b border-black/5 text-left text-xs uppercase text-ink-soft">
                <th className="pb-2 pr-2">Size</th><th className="pb-2 pr-2">Color</th><th className="pb-2 pr-2">SKU</th>
                <th className="pb-2 pr-2">Price (₹)</th><th className="pb-2 pr-2">Stock</th><th className="pb-2 pr-2">Active</th><th className="pb-2"></th>
              </tr></thead>
              <tbody>
                {variants.map((v, i) => (
                  <tr key={i} className="border-b border-black/5">
                    <td className="py-2 pr-2">
                      <Select value={v.size ?? ""} onChange={(e) => setVariants(variants.map((x, j) => j === i ? { ...x, size: e.target.value || null } : x))} className="h-9 w-24">
                        <option value="">—</option>{SIZES.map((s) => <option key={s}>{s}</option>)}
                      </Select>
                    </td>
                    <td className="py-2 pr-2"><Input value={v.color ?? ""} onChange={(e) => setVariants(variants.map((x, j) => j === i ? { ...x, color: e.target.value || null } : x))} className="h-9 w-32" placeholder="Color" /></td>
                    <td className="py-2 pr-2"><Input value={v.sku ?? ""} onChange={(e) => setVariants(variants.map((x, j) => j === i ? { ...x, sku: e.target.value || null } : x))} className="h-9 w-32" placeholder="Auto" /></td>
                    <td className="py-2 pr-2"><Input type="number" value={v.price ?? ""} onChange={(e) => setVariants(variants.map((x, j) => j === i ? { ...x, price: e.target.value ? Number(e.target.value) : null } : x))} className="h-9 w-24" placeholder="Same" /></td>
                    <td className="py-2 pr-2"><Input type="number" value={v.stock ?? 0} onChange={(e) => setVariants(variants.map((x, j) => j === i ? { ...x, stock: Number(e.target.value) || 0 } : x))} className="h-9 w-20" /></td>
                    <td className="py-2 pr-2"><Checkbox checked={v.isActive !== false} onChange={(e) => setVariants(variants.map((x, j) => j === i ? { ...x, isActive: e.target.checked } : x))} /></td>
                    <td className="py-2"><button onClick={() => setVariants(variants.filter((_, j) => j !== i))} className="text-ink-soft hover:text-red-600">✕</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Collections */}
      <div className="rounded-xl border border-black/5 bg-white p-5">
        <h3 className="font-heading text-lg text-ink">Collections</h3>
        <div className="mt-3 flex flex-wrap gap-2">
          {collections.map((c) => (
            <button key={c.id} type="button"
              onClick={() => setCollectionIds(collectionIds.includes(c.id) ? collectionIds.filter((x) => x !== c.id) : [...collectionIds, c.id])}
              className={`rounded-full border px-3.5 py-1.5 text-xs transition ${collectionIds.includes(c.id) ? "border-[#78364D] bg-[#78364D] text-white" : "border-black/15 text-ink hover:border-[#78364D]"}`}>
              {c.name}
            </button>
          ))}
        </div>
      </div>

      {/* SEO */}
      <div className="rounded-xl border border-black/5 bg-white p-5">
        <h3 className="font-heading text-lg text-ink">SEO</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {text("seoTitle", "SEO Title")}
          {text("seoDescription", "SEO Description", { textarea: true })}
        </div>
      </div>

      <div className="flex justify-end gap-3">
        <Button variant="outline" onClick={() => router.push("/admin/products")}>Cancel</Button>
        <Button onClick={save} disabled={saving}>{saving ? "Saving…" : productId ? "Save Changes" : "Create Product"}</Button>
      </div>
    </div>
  );
}
