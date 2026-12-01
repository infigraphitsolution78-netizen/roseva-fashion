"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, ChevronLeft, ChevronRight, SlidersHorizontal, X, SearchX } from "lucide-react";
import { cn } from "@/lib/utils";
import { toCardData, type ProductCardData } from "@/lib/storefront-types";
import { ProductCard } from "./product-card";

export interface FacetData {
  fabrics: string[]; patterns: string[]; occasions: string[]; fits: string[];
  colors: string[]; sizes: string[];
}
export interface BrowserResult {
  products: ProductCardData[]; total: number; page: number; pages: number; limit: number;
}
export interface Crumb { label: string; href?: string }
export interface BrowserCategory { name: string; slug: string }

interface Filters {
  category?: string; sort?: string; priceMin?: number; priceMax?: number;
  sizes: string[]; colors: string[]; fabrics: string[]; patterns: string[]; occasions: string[]; fits: string[];
  minDiscount?: number; inStock: boolean;
}

const SORT_OPTIONS = [
  { value: "", label: "Featured" },
  { value: "newest", label: "Newest First" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "popular", label: "Popularity" },
  { value: "bestselling", label: "Best Selling" },
  { value: "discount", label: "Highest Discount" },
];

const PRICE_PRESETS: { label: string; min?: number; max?: number }[] = [
  { label: "Under ₹499", max: 498 },
  { label: "₹499 – ₹999", min: 499, max: 999 },
  { label: "₹1,000 – ₹1,999", min: 1000, max: 1999 },
  { label: "₹2,000 & above", min: 2000 },
];
const DISCOUNT_OPTIONS = [10, 20, 30, 40];

const EMPTY_FILTERS: Filters = {
  sizes: [], colors: [], fabrics: [], patterns: [], occasions: [], fits: [], inStock: false,
};

type CardProduct = Parameters<typeof toCardData>[0];
interface ApiResult { products?: CardProduct[]; total?: number; page?: number; pages?: number; limit?: number; }

const list = (v?: string) => (v ? v.split(",").map((s) => s.trim()).filter(Boolean) : []);
const num = (v?: string) => { if (!v) return undefined; const n = Number(v); return Number.isFinite(n) ? n : undefined; };

function paramsToFilters(p: Record<string, string>): Filters {
  return {
    category: p.category || undefined, sort: p.sort || undefined,
    priceMin: num(p.priceMin), priceMax: num(p.priceMax),
    sizes: list(p.sizes), colors: list(p.colors), fabrics: list(p.fabrics),
    patterns: list(p.patterns), occasions: list(p.occasions), fits: list(p.fits),
    minDiscount: num(p.minDiscount), inStock: p.inStock === "1" || p.inStock === "true",
  };
}

function filtersToParams(base: Record<string, string>, f: Filters, page: number): URLSearchParams {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(base)) if (v) sp.set(k, v);
  if (f.category) sp.set("category", f.category);
  if (f.sort) sp.set("sort", f.sort);
  if (f.priceMin != null) sp.set("priceMin", String(f.priceMin));
  if (f.priceMax != null) sp.set("priceMax", String(f.priceMax));
  if (f.sizes.length) sp.set("sizes", f.sizes.join(","));
  if (f.colors.length) sp.set("colors", f.colors.join(","));
  if (f.fabrics.length) sp.set("fabrics", f.fabrics.join(","));
  if (f.patterns.length) sp.set("patterns", f.patterns.join(","));
  if (f.occasions.length) sp.set("occasions", f.occasions.join(","));
  if (f.fits.length) sp.set("fits", f.fits.join(","));
  if (f.minDiscount) sp.set("minDiscount", String(f.minDiscount));
  if (f.inStock) sp.set("inStock", "1");
  if (page > 1) sp.set("page", String(page));
  sp.set("limit", "24");
  return sp;
}

const toggleIn = (arr: string[], v: string) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

interface Chip { key: string; label: string; clear: (f: Filters) => Filters }
function activeChips(f: Filters): Chip[] {
  const chips: Chip[] = [];
  if (f.category) chips.push({ key: "category", label: f.category, clear: (x) => ({ ...x, category: undefined }) });
  if (f.priceMin != null || f.priceMax != null) {
    const preset = PRICE_PRESETS.find((p) => p.min === f.priceMin && p.max === f.priceMax);
    chips.push({ key: "price", label: preset?.label ?? `₹${f.priceMin ?? 0} – ₹${f.priceMax ?? "∞"}`, clear: (x) => ({ ...x, priceMin: undefined, priceMax: undefined }) });
  }
  const pushList = (key: "sizes" | "colors" | "fabrics" | "patterns" | "occasions" | "fits", label: string) => {
    (f[key] as string[]).forEach((v) =>
      chips.push({ key: `${key}:${v}`, label: `${label}: ${v}`, clear: (x) => ({ ...x, [key]: (x[key] as string[]).filter((y) => y !== v) }) })
    );
  };
  pushList("sizes", "Size"); pushList("colors", "Colour"); pushList("fabrics", "Fabric");
  pushList("patterns", "Pattern"); pushList("occasions", "Occasion"); pushList("fits", "Fit");
  if (f.minDiscount) chips.push({ key: "discount", label: `${f.minDiscount}% off & above`, clear: (x) => ({ ...x, minDiscount: undefined }) });
  if (f.inStock) chips.push({ key: "stock", label: "In stock only", clear: (x) => ({ ...x, inStock: false }) });
  return chips;
}

const KNOWN_HEX: Record<string, string> = {
  maroon: "#78364D", rose: "#E8B4C3", ivory: "#FFF3E4", champagne: "#D6B98C",
  blush: "#F4DCE3", espresso: "#3E2430", black: "#1c1c1c", white: "#ffffff",
  red: "#b91c1c", blue: "#1d4ed8", green: "#15803d", yellow: "#eab308", pink: "#ec4899",
};
const colorHex = (name: string) => KNOWN_HEX[name.toLowerCase()] ?? "#d8c4cc";

function pageRange(current: number, pages: number): (number | "…")[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const out: (number | "…")[] = [1];
  const start = Math.max(2, current - 1), end = Math.min(pages - 1, current + 1);
  if (start > 2) out.push("…");
  for (let i = start; i <= end; i++) out.push(i);
  if (end < pages - 1) out.push("…");
  out.push(pages);
  return out;
}

export function ProductBrowser({
  title, breadcrumbs, baseQuery, initialParams, facets, categories, initial, showCategoryFilter = false,
}: {
  title?: string; breadcrumbs?: Crumb[]; baseQuery: Record<string, string>;
  initialParams: Record<string, string>; facets: FacetData; categories: BrowserCategory[];
  initial: BrowserResult; showCategoryFilter?: boolean;
}) {
  const [filters, setFilters] = useState<Filters>(() => paramsToFilters(initialParams));
  const [result, setResult] = useState<BrowserResult>(initial);
  const [loading, setLoading] = useState(false);
  const [panel, setPanel] = useState<"filters" | "sort" | null>(null);
  const [draft, setDraft] = useState<Filters>(filters);
  const [draftSort, setDraftSort] = useState(filters.sort ?? "");
  const pathname = usePathname();
  const router = useRouter();

  const fetchProducts = useCallback(async (f: Filters, page: number) => {
    setLoading(true);
    try {
      const sp = filtersToParams(baseQuery, f, page);
      const res = await fetch(`/api/products?${sp.toString()}`);
      const d = (await res.json()) as { success?: boolean; data?: ApiResult };
      if (d.success && d.data) {
        setResult({
          products: (d.data.products ?? []).map((p) => toCardData(p)),
          total: d.data.total ?? 0, page: d.data.page ?? page,
          pages: d.data.pages ?? 1, limit: d.data.limit ?? 24,
        });
        const qs = sp.toString();
        router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
      }
    } catch { /* keep previous results */ } finally { setLoading(false); }
  }, [baseQuery, pathname, router]);

  const apply = useCallback((f: Filters, page = 1) => { setFilters(f); fetchProducts(f, page); }, [fetchProducts]);

  useEffect(() => {
    if (panel) document.body.style.overflow = "hidden";
    else document.body.style.overflow = "";
    return () => { document.body.style.overflow = ""; };
  }, [panel]);

  const chips = useMemo(() => activeChips(filters), [filters]);
  const sortLabel = SORT_OPTIONS.find((o) => o.value === (filters.sort ?? ""))?.label ?? "Featured";
  const isPriceActive = (f: Filters, min?: number, max?: number) => f.priceMin === min && f.priceMax === max;
  const pageNumbers = useMemo(() => pageRange(result.page, result.pages), [result.page, result.pages]);

  const openPanel = (p: "filters" | "sort") => { setDraft(filters); setDraftSort(filters.sort ?? ""); setPanel(p); };

  const renderFilterSections = (f: Filters, onChange: (nf: Filters) => void) => (
    <div className="space-y-6">
      {showCategoryFilter && categories.length > 0 && (
        <FilterSection title="Category">
          <div className="flex flex-wrap gap-1.5">
            <OptionPill active={!f.category} onClick={() => onChange({ ...f, category: undefined })}>All</OptionPill>
            {categories.map((c) => (
              <OptionPill key={c.slug} active={f.category === c.slug}
                onClick={() => onChange({ ...f, category: f.category === c.slug ? undefined : c.slug })}>
                {c.name}
              </OptionPill>
            ))}
          </div>
        </FilterSection>
      )}
      <FilterSection title="Price">
        <div className="flex flex-wrap gap-1.5">
          {PRICE_PRESETS.map((p) => (
            <OptionPill key={p.label} active={isPriceActive(f, p.min, p.max)}
              onClick={() => onChange(isPriceActive(f, p.min, p.max)
                ? { ...f, priceMin: undefined, priceMax: undefined }
                : { ...f, priceMin: p.min, priceMax: p.max })}>
              {p.label}
            </OptionPill>
          ))}
        </div>
      </FilterSection>
      {facets.sizes.length > 0 && (
        <FilterSection title="Size">
          <div className="flex flex-wrap gap-1.5">
            {facets.sizes.map((s) => (
              <OptionPill key={s} active={f.sizes.includes(s)} onClick={() => onChange({ ...f, sizes: toggleIn(f.sizes, s) })}>{s}</OptionPill>
            ))}
          </div>
        </FilterSection>
      )}
      {facets.colors.length > 0 && (
        <FilterSection title="Colour">
          <div className="flex flex-wrap gap-1.5">
            {facets.colors.map((c) => (
              <OptionPill key={c} active={f.colors.includes(c)} onClick={() => onChange({ ...f, colors: toggleIn(f.colors, c) })}>
                <span className="mr-1.5 inline-block h-3 w-3 rounded-full border border-black/15 align-middle" style={{ backgroundColor: colorHex(c) }} />{c}
              </OptionPill>
            ))}
          </div>
        </FilterSection>
      )}
      {facets.fabrics.length > 0 && <FilterSection title="Fabric"><ChipList values={facets.fabrics} selected={f.fabrics} onToggle={(v) => onChange({ ...f, fabrics: toggleIn(f.fabrics, v) })} /></FilterSection>}
      {facets.patterns.length > 0 && <FilterSection title="Pattern"><ChipList values={facets.patterns} selected={f.patterns} onToggle={(v) => onChange({ ...f, patterns: toggleIn(f.patterns, v) })} /></FilterSection>}
      {facets.occasions.length > 0 && <FilterSection title="Occasion"><ChipList values={facets.occasions} selected={f.occasions} onToggle={(v) => onChange({ ...f, occasions: toggleIn(f.occasions, v) })} /></FilterSection>}
      {facets.fits.length > 0 && <FilterSection title="Fit"><ChipList values={facets.fits} selected={f.fits} onToggle={(v) => onChange({ ...f, fits: toggleIn(f.fits, v) })} /></FilterSection>}
      <FilterSection title="Discount">
        <div className="flex flex-wrap gap-1.5">
          {DISCOUNT_OPTIONS.map((d) => (
            <OptionPill key={d} active={f.minDiscount === d} onClick={() => onChange({ ...f, minDiscount: f.minDiscount === d ? undefined : d })}>{d}% off & above</OptionPill>
          ))}
        </div>
      </FilterSection>
      <FilterSection title="Availability">
        <OptionPill active={f.inStock} onClick={() => onChange({ ...f, inStock: !f.inStock })}>In stock only</OptionPill>
      </FilterSection>
    </div>
  );

  return (
    <div className="container-x py-6 md:py-10">
      {breadcrumbs && breadcrumbs.length > 0 && (
        <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1.5 text-[11px] uppercase tracking-wider text-ink-soft md:text-xs">
          <Link href="/" className="hover:text-primary">Home</Link>
          {breadcrumbs.map((b, i) => (
            <span key={i} className="flex items-center gap-1.5">
              <ChevronRight size={11} className="text-ink-soft/50" />
              {b.href ? <Link href={b.href} className="hover:text-primary">{b.label}</Link> : <span className="text-ink">{b.label}</span>}
            </span>
          ))}
        </nav>
      )}
      {title && <h1 className="mb-5 font-heading text-[clamp(1.4rem,3.5vw,2.2rem)] font-medium text-ink">{title}</h1>}

      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-xs text-ink-soft md:text-sm" aria-live="polite">
          {loading ? "Loading…" : `${result.total.toLocaleString("en-IN")} ${result.total === 1 ? "product" : "products"}`}
        </p>
        <div className="flex items-center gap-2">
          <button onClick={() => openPanel("filters")}
            className="flex h-10 items-center gap-1.5 rounded-[var(--radius-btn)] border border-black/15 px-3.5 text-xs font-medium text-ink md:hidden">
            <SlidersHorizontal size={14} /> Filters
            {chips.length > 0 && <span className="flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[9px] font-bold text-white">{chips.length}</span>}
          </button>
          <button onClick={() => openPanel("sort")}
            className="flex h-10 items-center gap-1.5 rounded-[var(--radius-btn)] border border-black/15 px-3.5 text-xs font-medium text-ink md:hidden">
            Sort: {sortLabel} <ChevronDown size={13} />
          </button>
          <div className="relative hidden md:block">
            <select value={filters.sort ?? ""} aria-label="Sort products"
              onChange={(e) => apply({ ...filters, sort: e.target.value || undefined })}
              className="h-10 appearance-none rounded-[var(--radius-btn)] border border-black/15 bg-white pl-3.5 pr-9 text-xs font-medium text-ink outline-none focus:border-primary">
              {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <ChevronDown size={13} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-soft" />
          </div>
        </div>
      </div>

      {chips.length > 0 && (
        <div className="mb-5 flex flex-wrap items-center gap-1.5">
          {chips.map((c) => (
            <button key={c.key} onClick={() => apply(c.clear(filters))}
              className="flex items-center gap-1 rounded-full border border-black/10 bg-white px-2.5 py-1 text-[11px] text-ink transition hover:border-primary hover:text-primary">
              {c.label} <X size={11} />
            </button>
          ))}
          <button onClick={() => apply({ ...EMPTY_FILTERS })} className="px-1 text-[11px] font-medium text-primary hover:underline">Clear all</button>
        </div>
      )}

      <div className="flex gap-8">
        <aside className="hidden w-60 shrink-0 lg:block">
          <div className="sticky top-28 max-h-[calc(100vh-8rem)] overflow-y-auto pb-6 pr-1">
            {renderFilterSections(filters, (nf) => apply(nf))}
            {chips.length > 0 && (
              <button onClick={() => apply({ ...EMPTY_FILTERS })}
                className="mt-6 text-[11px] font-medium uppercase tracking-wider text-primary hover:underline">Clear all filters</button>
            )}
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          {result.products.length === 0 && !loading ? (
            <div className="flex flex-col items-center justify-center rounded-[var(--radius-card)] border border-black/5 bg-white px-6 py-20 text-center">
              <SearchX size={40} className="text-ink-soft/40" />
              <p className="mt-4 font-heading text-xl text-ink">No products found</p>
              <p className="mt-1 text-sm text-ink-soft">Try adjusting your filters or search terms.</p>
              <button onClick={() => apply({ ...EMPTY_FILTERS })}
                className="mt-6 rounded-[var(--radius-btn)] bg-primary px-8 py-3 text-xs font-semibold uppercase tracking-widest text-white hover:opacity-90">
                Clear all filters
              </button>
            </div>
          ) : (
            <div className={cn("grid grid-cols-2 gap-x-3 gap-y-6 transition-opacity md:grid-cols-3 xl:grid-cols-4", loading && "opacity-50")}>
              {result.products.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          )}
          {result.pages > 1 && !loading && (
            <div className="mt-10 flex items-center justify-center gap-1.5">
              <PageBtn disabled={result.page <= 1} onClick={() => apply(filters, result.page - 1)} aria-label="Previous page"><ChevronLeft size={15} /></PageBtn>
              {pageNumbers.map((n, i) => n === "…" ? <span key={`e${i}`} className="px-1 text-sm text-ink-soft">…</span> : (
                <PageBtn key={n} active={n === result.page} onClick={() => apply(filters, n)}>{n}</PageBtn>
              ))}
              <PageBtn disabled={result.page >= result.pages} onClick={() => apply(filters, result.page + 1)} aria-label="Next page"><ChevronRight size={15} /></PageBtn>
            </div>
          )}
        </div>
      </div>

      {panel === "filters" && (
        <div className="fixed inset-0 z-[90] lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setPanel(null)} />
          <div className="absolute inset-x-0 bottom-0 flex max-h-[88vh] flex-col rounded-t-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-black/5 px-5 py-4">
              <h2 className="font-heading text-lg text-ink">Filters</h2>
              <div className="flex items-center gap-4">
                <button onClick={() => setDraft({ ...EMPTY_FILTERS })} className="text-xs font-medium text-primary hover:underline">Clear All</button>
                <button onClick={() => setPanel(null)} className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-black/5" aria-label="Close filters"><X size={18} /></button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-5">{renderFilterSections(draft, setDraft)}</div>
            <div className="border-t border-black/5 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
              <button onClick={() => { apply(draft); setPanel(null); }}
                className="h-12 w-full rounded-[var(--radius-btn)] bg-primary text-xs font-semibold uppercase tracking-widest text-white hover:opacity-90">Apply Filters</button>
            </div>
          </div>
        </div>
      )}

      {panel === "sort" && (
        <div className="fixed inset-0 z-[90] lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setPanel(null)} />
          <div className="absolute inset-x-0 bottom-0 rounded-t-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-black/5 px-5 py-4">
              <h2 className="font-heading text-lg text-ink">Sort By</h2>
              <button onClick={() => setPanel(null)} className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-black/5" aria-label="Close sort"><X size={18} /></button>
            </div>
            <div className="p-3">
              {SORT_OPTIONS.map((o) => (
                <button key={o.value}
                  onClick={() => setDraftSort(o.value)}
                  className={cn("flex w-full items-center justify-between rounded-lg px-4 py-3 text-left text-sm", draftSort === o.value ? "bg-primary/5 font-medium text-primary" : "text-ink hover:bg-black/5")}>
                  {o.label}{draftSort === o.value && <span className="h-2 w-2 rounded-full bg-primary" />}
                </button>
              ))}
            </div>
            <div className="border-t border-black/5 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
              <button onClick={() => { apply({ ...filters, sort: draftSort || undefined }); setPanel(null); }}
                className="h-12 w-full rounded-[var(--radius-btn)] bg-primary text-xs font-semibold uppercase tracking-widest text-white hover:opacity-90">Apply</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function FilterSection({ title, children }: { title: string; children: ReactNode }) {
  return <section><h3 className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-ink">{title}</h3>{children}</section>;
}
function OptionPill({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button onClick={onClick}
      className={cn("rounded-full border px-3 py-1.5 text-[11px] font-medium transition", active ? "border-primary bg-primary text-white" : "border-black/10 bg-white text-ink hover:border-primary/60")}>
      {children}
    </button>
  );
}
function ChipList({ values, selected, onToggle }: { values: string[]; selected: string[]; onToggle: (v: string) => void }) {
  return <div className="flex flex-wrap gap-1.5">{values.map((v) => <OptionPill key={v} active={selected.includes(v)} onClick={() => onToggle(v)}>{v}</OptionPill>)}</div>;
}
function PageBtn({ children, onClick, active, disabled, "aria-label": ariaLabel }: { children: ReactNode; onClick: () => void; active?: boolean; disabled?: boolean; "aria-label"?: string }) {
  return (
    <button onClick={onClick} disabled={disabled} aria-label={ariaLabel} aria-current={active ? "page" : undefined}
      className={cn("flex h-9 min-w-9 items-center justify-center rounded-[var(--radius-btn)] border px-2 text-xs font-medium transition", active ? "border-primary bg-primary text-white" : "border-black/10 bg-white text-ink hover:border-primary", disabled && "cursor-not-allowed opacity-40")}>
      {children}
    </button>
  );
}
