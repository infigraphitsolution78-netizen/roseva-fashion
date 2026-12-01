import { NextResponse } from "next/server";
import type { ProductQuery } from "./catalog";

export function ok(data: unknown, init?: ResponseInit) {
  return NextResponse.json({ success: true, data }, init);
}

export function fail(message: string, status = 400) {
  return NextResponse.json({ success: false, error: message }, { status });
}

export async function readJson(req: Request): Promise<Record<string, unknown>> {
  try { return (await req.json()) as Record<string, unknown>; }
  catch { return {}; }
}

export function parseList(v: string | null): string[] | undefined {
  if (!v) return undefined;
  const arr = v.split(",").map((s) => s.trim()).filter(Boolean);
  return arr.length ? arr : undefined;
}

export function parseProductQuery(sp: URLSearchParams): ProductQuery {
  const num = (k: string) => {
    const v = sp.get(k);
    if (v === null || v === "") return undefined;
    const n = Number(v);
    return Number.isFinite(n) ? n : undefined;
  };
  return {
    q: sp.get("q") ?? undefined,
    category: sp.get("category") ?? undefined,
    subcategory: sp.get("subcategory") ?? undefined,
    collection: sp.get("collection") ?? undefined,
    sort: sp.get("sort") ?? undefined,
    priceMin: num("priceMin"),
    priceMax: num("priceMax"),
    sizes: parseList(sp.get("sizes")),
    colors: parseList(sp.get("colors")),
    fabrics: parseList(sp.get("fabrics")),
    patterns: parseList(sp.get("patterns")),
    occasions: parseList(sp.get("occasions")),
    fits: parseList(sp.get("fits")),
    minDiscount: num("minDiscount"),
    inStock: sp.get("inStock") === "1" || sp.get("inStock") === "true" ? true : undefined,
    featured: sp.get("featured") === "1" ? true : undefined,
    trending: sp.get("trending") === "1" ? true : undefined,
    bestSeller: sp.get("bestSeller") === "1" ? true : undefined,
    newArrival: sp.get("newArrival") === "1" ? true : undefined,
    onSale: sp.get("onSale") === "1" ? true : undefined,
    ids: parseList(sp.get("ids")),
    page: num("page"),
    limit: num("limit"),
  };
}
