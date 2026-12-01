"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, qs, PageHeader, Button, Input, Select, Badge, Table, Pagination, Spinner, ConfirmDialog, useToast } from "@/components/admin/ui";
import { formatINR } from "@/lib/utils";

interface ProductRow {
  id: string; name: string; slug: string; sku: string | null; price: number; mrp: number; status: string;
  isFeatured: boolean; isTrending: boolean; isBestSeller: boolean; isNewArrival: boolean; isOnSale: boolean;
  category: { name: string } | null; images: { url: string }[]; variants: { stock: number }[];
}

const STATUS_TONE: Record<string, "green" | "amber" | "gray"> = { published: "green", draft: "amber", archived: "gray" };

export default function ProductsPage() {
  const [data, setData] = useState<{ products: ProductRow[]; total: number; page: number; pages: number } | null>(null);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const toast = useToast();
  const router = useRouter();

  const load = useCallback(() => {
    api<{ products: ProductRow[]; total: number; page: number; pages: number }>(`/api/admin/products${qs({ q, status, page })}`)
      .then(setData).catch(() => {});
  }, [q, status, page]);
  useEffect(() => { const t = setTimeout(load, 300); return () => clearTimeout(t); }, [load]);

  const duplicate = async (id: string) => {
    try { await api(`/api/admin/products/${id}/duplicate`, { method: "POST" }); toast("Product duplicated"); load(); }
    catch (e) { toast(e instanceof Error ? e.message : "Failed", "error"); }
  };
  const remove = async () => {
    if (!deleteId) return;
    try { await api(`/api/admin/products/${deleteId}`, { method: "DELETE" }); toast("Product deleted"); load(); }
    catch (e) { toast(e instanceof Error ? e.message : "Failed", "error"); }
  };

  return (
    <div>
      <PageHeader title="Products" subtitle={`${data?.total ?? 0} total`} actions={
        <Link href="/admin/products/new"><Button>+ New Product</Button></Link>
      } />
      <div className="mb-4 flex flex-wrap gap-2">
        <Input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search name or SKU…" className="w-64" />
        <Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="w-40">
          <option value="">All statuses</option><option value="published">Published</option><option value="draft">Draft</option><option value="archived">Archived</option>
        </Select>
      </div>
      {!data ? <div className="flex justify-center py-16"><Spinner /></div> : (
        <>
          <Table head={["Product", "Category", "Price", "Stock", "Flags", "Status", "Actions"]}>
            {data.products.map((p) => {
              const stock = p.variants.length ? p.variants.reduce((s, v) => s + v.stock, 0) : 0;
              return (
                <tr key={p.id} className="hover:bg-black/[0.02]">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-8 shrink-0 overflow-hidden rounded bg-black/[0.04]">
                        {p.images[0] && <img src={p.images[0].url} alt="" className="h-full w-full object-cover" />}
                      </div>
                      <div className="min-w-0">
                        <Link href={`/admin/products/${p.id}`} className="block truncate font-medium text-ink hover:text-primary">{p.name}</Link>
                        <p className="text-[11px] text-ink-soft">{p.sku ?? p.slug}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-ink-soft">{p.category?.name ?? "—"}</td>
                  <td className="px-4 py-3"><span className="font-medium">{formatINR(p.price)}</span> <span className="text-xs text-ink-soft line-through">{formatINR(p.mrp)}</span></td>
                  <td className="px-4 py-3">{stock}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {p.isFeatured && <Badge tone="rose">Featured</Badge>}
                      {p.isTrending && <Badge tone="amber">Trending</Badge>}
                      {p.isBestSeller && <Badge tone="green">Best</Badge>}
                      {p.isNewArrival && <Badge tone="gray">New</Badge>}
                      {p.isOnSale && <Badge tone="red">Sale</Badge>}
                    </div>
                  </td>
                  <td className="px-4 py-3"><Badge tone={STATUS_TONE[p.status] ?? "gray"}>{p.status}</Badge></td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1">
                      <Link href={`/admin/products/${p.id}`} className="rounded px-2 py-1 text-xs text-primary hover:bg-primary/5">Edit</Link>
                      <button onClick={() => duplicate(p.id)} className="rounded px-2 py-1 text-xs text-ink-soft hover:bg-black/5">Dup</button>
                      <button onClick={() => setDeleteId(p.id)} className="rounded px-2 py-1 text-xs text-red-600 hover:bg-red-50">Del</button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </Table>
          <Pagination page={data.page} pages={data.pages} onPage={setPage} />
        </>
      )}
      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={remove} title="Delete product" message="This permanently deletes the product, its images, variants and reviews. This cannot be undone." danger />
    </div>
  );
}
