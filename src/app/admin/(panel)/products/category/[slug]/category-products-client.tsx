"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { api, qs, PageHeader, Button, Input, Select, Badge, Table, Pagination, Spinner, ConfirmDialog, useToast } from "@/components/admin/ui";
import { formatINR } from "@/lib/utils";

interface ProductRow {
  id: string; name: string; slug: string; sku: string | null; price: number; mrp: number; status: string;
  category: { name: string } | null; subcategory: { name: string } | null;
  images: { url: string }[]; variants: { stock: number }[];
}
interface Sub { id: string; name: string; slug: string }
interface Cat { id: string; name: string; slug: string; image: string | null; parent: { name: string; slug: string } | null }

const STATUS_TONE: Record<string, "green" | "amber" | "gray"> = { published: "green", draft: "amber", archived: "gray" };

export function CategoryProductsClient({ category, subcategories, stats }: {
  category: Cat; subcategories: Sub[];
  stats: { total: number; published: number; draft: number; outOfStock: number };
}) {
  const [data, setData] = useState<{ products: ProductRow[]; total: number; page: number; pages: number } | null>(null);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [stock, setStock] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [bulkDelete, setBulkDelete] = useState(false);
  const [bulkCat, setBulkCat] = useState(false);
  const [moveCat, setMoveCat] = useState("");
  const [toast, setToast] = useState<{ msg: string; err?: boolean } | null>(null);
  const notify = (msg: string, err = false) => { setToast({ msg, err }); setTimeout(() => setToast(null), 3000); };

  const load = useCallback(() => {
    api<{ products: ProductRow[]; total: number; page: number; pages: number }>(
      `/api/admin/products${qs({ q, status, stock, category: category.slug, page })}`
    ).then(setData).catch(() => {});
  }, [q, status, stock, category.slug, page]);
  useEffect(() => { const t = setTimeout(load, 300); return () => clearTimeout(t); }, [load]);

  const ids = [...selected];
  const bulk = async (action: string, extra: Record<string, unknown> = {}) => {
    try {
      const r = await api<{ updated?: number; deleted?: number }>("/api/admin/products/bulk", {
        method: "POST", json: { ids, action, ...extra },
      });
      notify(`${action === "delete" ? "Deleted" : "Updated"} ${r.deleted ?? r.updated ?? 0} product(s)`);
      setSelected(new Set()); load();
      return true;
    } catch (e) { notify(e instanceof Error ? e.message : "Bulk action failed", true); return false; }
  };

  const duplicate = async (id: string) => {
    try { await api(`/api/admin/products/${id}/duplicate`, { method: "POST" }); notify("Product duplicated"); load(); }
    catch (e) { notify(e instanceof Error ? e.message : "Failed", true); }
  };
  const remove = async () => {
    if (!deleteId) return;
    try { await api(`/api/admin/products/${deleteId}`, { method: "DELETE" }); notify("Product deleted"); load(); }
    catch (e) { notify(e instanceof Error ? e.message : "Failed", true); }
  };

  const statCards = [
    ["Total", stats.total], ["Published", stats.published], ["Draft", stats.draft], ["Out of stock variants", stats.outOfStock],
  ];

  return (
    <div>
      {toast && <div className={`fixed right-4 top-16 z-50 rounded-lg px-4 py-2 text-sm shadow-lg ${toast.err ? "bg-red-600 text-white" : "bg-[#2A1620] text-white"}`}>{toast.msg}</div>}
      <PageHeader
        title={category.name}
        subtitle={category.parent ? `Subcategory of ${category.parent.name}` : "Category products"}
        actions={<Link href={`/admin/products/category/${category.slug}/new`}><Button>+ Add Product</Button></Link>}
      />
      {/* Breadcrumb + stats */}
      <div className="mb-4 flex flex-wrap items-center gap-2 text-xs text-ink-soft">
        <Link href="/admin/products" className="hover:text-primary">Products</Link>
        <span>/</span>
        {category.parent && <><Link href={`/admin/products/category/${category.parent.slug}`} className="hover:text-primary">{category.parent.name}</Link><span>/</span></>}
        <span className="font-medium text-ink">{category.name}</span>
        {subcategories.length > 0 && (
          <span className="ml-3 flex flex-wrap gap-1.5">
            {subcategories.map((s) => (
              <Link key={s.id} href={`/admin/products/category/${s.slug}`} className="rounded-full bg-black/5 px-2.5 py-1 text-[11px] hover:bg-primary/10 hover:text-primary">{s.name}</Link>
            ))}
          </span>
        )}
      </div>
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {statCards.map(([label, n]) => (
          <div key={label} className="rounded-xl border border-black/5 bg-white px-4 py-3">
            <p className="text-[11px] uppercase tracking-wider text-ink-soft">{label}</p>
            <p className="font-heading text-xl text-ink">{n}</p>
          </div>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        <Input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search name or SKU…" className="w-64" />
        <Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="w-36">
          <option value="">All statuses</option><option value="published">Published</option><option value="draft">Draft</option><option value="archived">Archived</option>
        </Select>
        <Select value={stock} onChange={(e) => { setStock(e.target.value); setPage(1); }} className="w-36">
          <option value="">Any stock</option><option value="in">In stock</option><option value="low">Low stock</option><option value="out">Out of stock</option>
        </Select>
      </div>

      {/* Bulk bar */}
      {selected.size > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-primary/20 bg-primary/5 px-4 py-2.5">
          <span className="text-xs font-medium text-primary">{selected.size} selected</span>
          <Button variant="outline" className="h-8 px-3 text-xs" onClick={() => bulk("publish")}>Publish</Button>
          <Button variant="outline" className="h-8 px-3 text-xs" onClick={() => bulk("draft")}>Unpublish</Button>
          <Button variant="outline" className="h-8 px-3 text-xs" onClick={() => bulk("archive")}>Archive</Button>
          <Button variant="outline" className="h-8 px-3 text-xs" onClick={async () => { const v = prompt("Set stock for all variants:", "10"); if (v != null && await bulk("stock", { value: Number(v) })) {} }}>Set stock</Button>
          <Button variant="outline" className="h-8 px-3 text-xs" onClick={() => setBulkCat(true)}>Move category</Button>
          <Button variant="outline" className="h-8 px-3 text-xs text-red-600" onClick={() => setBulkDelete(true)}>Delete</Button>
          <button onClick={() => setSelected(new Set())} className="ml-auto text-xs text-ink-soft hover:text-ink">Clear</button>
        </div>
      )}

      {!data ? <div className="flex justify-center py-16"><Spinner /></div> : (
        <>
          <Table head={[<input type="checkbox" key="all" checked={data.products.length > 0 && selected.size === data.products.length} onChange={(e) => setSelected(e.target.checked ? new Set(data.products.map((p) => p.id)) : new Set())} />, "Product", "Category", "Price", "Stock", "Status", "Actions"]}>
            {data.products.map((p) => {
              const stockTotal = p.variants.reduce((s, v) => s + v.stock, 0);
              return (
                <tr key={p.id} className="hover:bg-black/[0.02]">
                  <td className="px-3 py-3"><input type="checkbox" checked={selected.has(p.id)} onChange={(e) => { const n = new Set(selected); e.target.checked ? n.add(p.id) : n.delete(p.id); setSelected(n); }} /></td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-8 shrink-0 overflow-hidden rounded bg-black/[0.04]">
                        {p.images[0] && <img src={p.images[0].url} alt="" className="h-full w-full object-cover" />}
                      </div>
                      <div className="min-w-0">
                        <Link href={`/admin/products/${p.id}?from=${category.slug}`} className="block truncate font-medium text-ink hover:text-primary">{p.name}</Link>
                        <p className="text-[11px] text-ink-soft">{p.sku ?? p.slug}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-ink-soft">{p.subcategory?.name ?? p.category?.name ?? "—"}</td>
                  <td className="px-4 py-3"><span className="font-medium">{formatINR(p.price)}</span> <span className="text-xs text-ink-soft line-through">{formatINR(p.mrp)}</span></td>
                  <td className="px-4 py-3">{stockTotal}</td>
                  <td className="px-4 py-3"><Badge tone={STATUS_TONE[p.status] ?? "gray"}>{p.status}</Badge></td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1">
                      <Link href={`/admin/products/${p.id}?from=${category.slug}`} className="rounded px-2 py-1 text-xs text-primary hover:bg-primary/5">Edit</Link>
                      <a href={`/product/${p.slug}`} target="_blank" className="rounded px-2 py-1 text-xs text-ink-soft hover:bg-black/5">View</a>
                      <button onClick={() => duplicate(p.id)} className="rounded px-2 py-1 text-xs text-ink-soft hover:bg-black/5">Dup</button>
                      <button onClick={() => setDeleteId(p.id)} className="rounded px-2 py-1 text-xs text-red-600 hover:bg-red-50">Del</button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </Table>
          {data.products.length === 0 && <p className="py-10 text-center text-sm text-ink-soft">No products in this category yet.</p>}
          <Pagination page={data.page} pages={data.pages} onPage={setPage} />
        </>
      )}

      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={remove} title="Delete product" message="This permanently deletes the product, its images, variants and reviews." danger />
      <ConfirmDialog open={bulkDelete} onClose={() => setBulkDelete(false)} onConfirm={async () => { if (await bulk("delete")) setBulkDelete(false); }} title={`Delete ${selected.size} products`} message="This permanently deletes the selected products, their images, variants and reviews." danger />

      {/* Move category modal */}
      {bulkCat && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setBulkCat(false)}>
          <div className="w-full max-w-sm rounded-xl bg-white p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-heading text-lg text-ink">Move {selected.size} product(s)</h3>
            <div className="mt-3">
              <Select value={moveCat} onChange={(e) => setMoveCat(e.target.value)} className="w-full">
                <option value="">Select category…</option>
                {subcategories.map((s) => <option key={s.id} value={s.id}>{s.name} (subcategory)</option>)}
                <option value={category.id}>{category.name} (category)</option>
              </Select>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setBulkCat(false)}>Cancel</Button>
              <Button disabled={!moveCat} onClick={async () => {
                const isSub = subcategories.some((s) => s.id === moveCat);
                if (await bulk("category", isSub ? { subcategoryId: moveCat } : { categoryId: moveCat, subcategoryId: null })) setBulkCat(false);
              }}>Move</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
