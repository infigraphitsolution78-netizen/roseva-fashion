"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { Heart, ShoppingBag, Search, Menu, X, ChevronDown } from "lucide-react";
import { cn, formatINR } from "@/lib/utils";
import { useCart } from "@/components/cart-provider";
import { useWishlist } from "@/components/wishlist-provider";
import type { DEFAULT_SITE, DEFAULT_THEME } from "@/lib/defaults";

interface NavChild { label: string; url: string }
interface NavItem { label: string; url: string; children: NavChild[] }

interface Props {
  site: typeof DEFAULT_SITE;
  theme: typeof DEFAULT_THEME;
  nav: NavItem[];
  announcementText: string;
  announcementLink?: string;
}

interface Suggest {
  products: { id: string; name: string; slug: string; price: number; images: { url: string }[] }[];
  categories: { name: string; slug: string; image: string | null }[];
  collections: { name: string; slug: string; image: string | null }[];
}

export function HeaderClient({ site, nav, announcementText, announcementLink }: Props) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [suggest, setSuggest] = useState<Suggest | null>(null);
  const [recent, setRecent] = useState<string[]>([]);
  const { count: cartCount, openCart } = useCart();
  const { count: wishCount } = useWishlist();
  const router = useRouter();
  const pathname = usePathname();
  const searchRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      try { setRecent(JSON.parse(localStorage.getItem("roseva_recent_searches") ?? "[]")); } catch {}
    }, 0);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (menuOpen || searchOpen) document.body.style.overflow = "hidden";
    else document.body.style.overflow = "";
    return () => { document.body.style.overflow = ""; };
  }, [menuOpen, searchOpen]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setSearchOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const onQuery = (v: string) => {
    setQuery(v);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (v.trim().length < 2) { setSuggest(null); return; }
    debounceRef.current = setTimeout(async () => {
      try {
        const r = await fetch(`/api/search?q=${encodeURIComponent(v)}`);
        const d = await r.json();
        setSuggest(d.data ?? null);
      } catch { setSuggest(null); }
    }, 250);
  };

  const submitSearch = (term?: string) => {
    const q = (term ?? query).trim();
    if (!q) return;
    const recents = [q, ...recent.filter((r) => r !== q)].slice(0, 6);
    setRecent(recents);
    localStorage.setItem("roseva_recent_searches", JSON.stringify(recents));
    setSearchOpen(false);
    setQuery("");
    router.push(`/search?q=${encodeURIComponent(q)}`);
  };

  const siteName = site.siteName || "ROSÉVA";
  const tagline = site.tagline || "Beautifully You.";

  return (
    <header className="sticky top-0 z-50">
      {/* Row 1 — Announcement bar */}
      {announcementText && (
        <div className="flex h-[30px] items-center justify-center bg-primary px-4 text-center text-[11px] font-medium tracking-wide text-white md:h-[30px] md:text-xs">
          <Link href={announcementLink || "#"} className="truncate transition hover:opacity-80">
            {announcementText}
          </Link>
        </div>
      )}

      {/* Row 2 — Main header */}
      <div className={cn("border-b border-black/5 bg-[var(--color-bg)]/95 backdrop-blur transition-shadow", scrolled && "shadow-sm")}>
        <div className="container-x">
          {/* Desktop: grid — search | logo | icons */}
          <div className="hidden h-[78px] grid-cols-[1fr_auto_1fr] items-center gap-6 md:grid">
            {/* Left: search */}
            <div className="flex items-center justify-start" ref={searchRef}>
              <div className="relative w-full max-w-[300px]">
                <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-soft" />
                <input
                  value={query}
                  onChange={(e) => onQuery(e.target.value)}
                  onFocus={() => setSearchOpen(true)}
                  onKeyDown={(e) => e.key === "Enter" && submitSearch()}
                  placeholder="Search dresses, kurtis, fabrics…"
                  className="h-10 w-full rounded-full border border-black/10 bg-white/70 pl-9 pr-4 text-[13px] text-ink outline-none transition placeholder:text-ink-soft/60 focus:border-primary/50 focus:bg-white"
                />
                {searchOpen && query !== undefined && (
                  <SearchPanel
                    query={query}
                    onQuery={onQuery}
                    suggest={suggest}
                    recent={recent}
                    onSubmit={submitSearch}
                    onPick={(slug) => { setSearchOpen(false); router.push(`/product/${slug}`); }}
                  />
                )}
              </div>
            </div>

            {/* Center: logo + tagline */}
            <div className="flex flex-col items-center">
              <Link href="/" className="font-heading text-[26px] font-semibold leading-none tracking-[0.22em] text-ink">
                {siteName}
              </Link>
              <span className="mt-1 text-[10px] font-medium italic tracking-[0.08em] text-primary/80">{tagline}</span>
            </div>

            {/* Right: icons */}
            <div className="flex items-center justify-end gap-1">
              <Link href="/wishlist" className="relative flex h-10 w-10 items-center justify-center rounded-full transition hover:bg-black/5" aria-label="Wishlist">
                <Heart size={19} />
                {wishCount > 0 && <Badge n={wishCount} />}
              </Link>
              <button onClick={openCart} className="relative flex h-10 w-10 items-center justify-center rounded-full transition hover:bg-black/5" aria-label="Shopping bag">
                <ShoppingBag size={19} />
                {cartCount > 0 && <Badge n={cartCount} />}
              </button>
            </div>
          </div>

          {/* Mobile: hamburger | logo | icons */}
          <div className="flex h-14 items-center justify-between md:hidden">
            <button onClick={() => setMenuOpen(true)} className="flex h-10 w-10 items-center justify-center" aria-label="Open menu">
              <Menu size={21} />
            </button>
            <Link href="/" className="flex flex-col items-center">
              <span className="font-heading text-[23px] font-semibold leading-none tracking-[0.2em] text-ink">{siteName}</span>
              <span className="mt-0.5 text-[8.5px] font-medium italic tracking-[0.06em] text-primary/80">{tagline}</span>
            </Link>
            <div className="flex items-center gap-0.5">
              <button onClick={() => setSearchOpen(true)} className="flex h-10 w-10 items-center justify-center" aria-label="Search">
                <Search size={19} />
              </button>
              <Link href="/wishlist" className="relative flex h-10 w-10 items-center justify-center" aria-label="Wishlist">
                <Heart size={19} />
                {wishCount > 0 && <Badge n={wishCount} />}
              </Link>
              <button onClick={openCart} className="relative flex h-10 w-10 items-center justify-center" aria-label="Bag">
                <ShoppingBag size={19} />
                {cartCount > 0 && <Badge n={cartCount} />}
              </button>
            </div>
          </div>
        </div>

        {/* Row 3 — Desktop navigation (rendered once) */}
        {nav.length > 0 && (
          <nav className="hidden border-t border-black/5 md:block" aria-label="Primary">
            <div className="container-x flex items-center justify-center gap-7 py-[9px]">
              {nav.map((item) => (
                <NavMenuItem key={item.label} item={item} pathname={pathname} />
              ))}
            </div>
          </nav>
        )}
      </div>

      {/* Mobile: horizontally scrollable category strip */}
      {nav.length > 0 && (
        <div className="border-b border-black/5 bg-[var(--color-bg)] md:hidden">
          <div className="no-scrollbar flex items-center gap-5 overflow-x-auto px-4 py-2">
            {nav.map((item) => (
              <Link
                key={item.label}
                href={item.url}
                className={cn(
                  "shrink-0 whitespace-nowrap text-[11.5px] font-medium uppercase tracking-[0.12em] transition",
                  isActive(pathname, item.url) ? "text-primary" : "text-ink/75"
                )}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Mobile menu drawer */}
      {menuOpen && (
        <div className="fixed inset-0 z-[80] md:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMenuOpen(false)} />
          <div className="absolute left-0 top-0 flex h-full w-[85%] max-w-sm flex-col bg-white shadow-2xl">
            <div className="flex h-14 items-center justify-between border-b border-black/5 px-4">
              <span className="font-heading text-lg tracking-[0.18em] text-ink">{siteName}</span>
              <button onClick={() => setMenuOpen(false)} className="flex h-10 w-10 items-center justify-center" aria-label="Close menu">
                <X size={22} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-4 py-3">
              {nav.map((item) => (
                <div key={item.label} className="border-b border-black/5">
                  <Link
                    href={item.url}
                    onClick={() => setMenuOpen(false)}
                    className="block py-3 font-heading text-lg text-ink"
                  >
                    {item.label}
                  </Link>
                  {item.children.length > 0 && (
                    <div className="pb-3 pl-3">
                      {item.children.map((c) => (
                        <Link
                          key={c.label}
                          href={c.url}
                          onClick={() => setMenuOpen(false)}
                          className="block py-1.5 text-sm text-ink-soft"
                        >
                          {c.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              <div className="mt-4 space-y-1">
                {[
                  ["Wishlist", "/wishlist"],
                  ["Track Order", "/track-order"],
                  ["Size Guide", "/size-guide"],
                  ["Contact Us", "/contact"],
                ].map(([label, url]) => (
                  <Link key={url} href={url} onClick={() => setMenuOpen(false)} className="block py-2 text-sm text-ink-soft">
                    {label}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mobile search overlay */}
      {searchOpen && (
        <div className="fixed inset-0 z-[80] bg-white md:hidden">
          <div className="flex h-14 items-center gap-2 border-b border-black/5 px-3">
            <Search size={18} className="text-ink-soft" />
            <input
              autoFocus
              value={query}
              onChange={(e) => onQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && submitSearch()}
              placeholder="Search products, fabrics…"
              className="h-full flex-1 bg-transparent text-[15px] outline-none"
            />
            <button onClick={() => setSearchOpen(false)} className="flex h-10 w-10 items-center justify-center" aria-label="Close search">
              <X size={20} />
            </button>
          </div>
          <MobileSearchResults query={query} suggest={suggest} recent={recent} onSubmit={submitSearch} onPick={(slug) => { setSearchOpen(false); router.push(`/product/${slug}`); }} />
        </div>
      )}
    </header>
  );
}

function isActive(pathname: string, url: string) {
  return url !== "#" && (pathname === url || pathname.startsWith(url + "/"));
}

function Badge({ n }: { n: number }) {
  return (
    <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold text-white">
      {n > 99 ? "99+" : n}
    </span>
  );
}

function NavMenuItem({ item, pathname }: { item: NavItem; pathname: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const hasChildren = item.children.length > 0;
  const sale = /sale/i.test(item.label);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  return (
    <div
      ref={ref}
      className="relative"
      onMouseEnter={() => hasChildren && setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <Link
        href={item.url}
        onClick={() => hasChildren && setOpen((o) => !o)}
        aria-expanded={hasChildren ? open : undefined}
        aria-haspopup={hasChildren ? "true" : undefined}
        className={cn(
          "relative flex items-center gap-1 whitespace-nowrap py-1 text-[12.5px] font-medium uppercase tracking-[0.13em] transition-colors",
          isActive(pathname, item.url) ? "text-primary" : sale ? "text-primary/90" : "text-ink/75 hover:text-primary",
        )}
      >
        {item.label}
        {hasChildren && <ChevronDown size={11} className={cn("transition-transform duration-200", open && "rotate-180")} />}
        <span className={cn("absolute -bottom-0.5 left-0 h-px bg-primary transition-all duration-300", isActive(pathname, item.url) || open ? "w-full" : "w-0 group-hover:w-full")} />
      </Link>
      {hasChildren && open && (
        <div className="absolute left-1/2 top-full z-50 -translate-x-1/2 pt-2">
          <div className="min-w-[190px] overflow-hidden rounded-lg border border-black/5 bg-white py-1.5 shadow-xl">
            {item.children.map((c) => (
              <Link
                key={c.label}
                href={c.url}
                onClick={() => setOpen(false)}
                className="block whitespace-nowrap px-4 py-2 text-[12.5px] text-ink/80 transition hover:bg-bg hover:text-primary"
              >
                {c.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function SearchPanel({ query, onQuery, suggest, recent, onSubmit, onPick }: {
  query: string;
  onQuery: (v: string) => void;
  suggest: Suggest | null;
  recent: string[];
  onSubmit: (term?: string) => void;
  onPick: (slug: string) => void;
}) {
  return (
    <div className="absolute left-0 top-full z-50 mt-2 w-[min(420px,90vw)] overflow-hidden rounded-xl border border-black/5 bg-white shadow-2xl">
      <div className="flex items-center gap-2 border-b border-black/5 px-4">
        <Search size={16} className="text-ink-soft" />
        <input
          autoFocus
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && onSubmit()}
          placeholder="Search for products…"
          className="h-12 flex-1 bg-transparent text-sm outline-none"
        />
      </div>
      <div className="max-h-[60vh] overflow-y-auto p-3">
        {!query && recent.length > 0 && (
          <div className="mb-2">
            <p className="px-1 pb-1 text-[11px] font-medium uppercase tracking-wider text-ink-soft">Recent</p>
            {recent.map((r) => (
              <button key={r} onClick={() => onSubmit(r)} className="block w-full rounded-lg px-2 py-1.5 text-left text-sm text-ink hover:bg-bg">
                {r}
              </button>
            ))}
          </div>
        )}
        {query && suggest && (
          <>
            {suggest.products.length > 0 && (
              <div className="mb-2">
                <p className="px-1 pb-1 text-[11px] font-medium uppercase tracking-wider text-ink-soft">Products</p>
                {suggest.products.map((p) => (
                  <button key={p.id} onClick={() => onPick(p.slug)} className="flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-bg">
                    <span className="h-10 w-8 shrink-0 overflow-hidden rounded bg-bg">
                      {p.images[0] && <img src={p.images[0].url} alt="" className="h-full w-full object-cover" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm text-ink">{p.name}</span>
                      <span className="text-xs text-primary">{formatINR(p.price)}</span>
                    </span>
                  </button>
                ))}
              </div>
            )}
            {suggest.categories.length > 0 && (
              <div className="mb-2">
                <p className="px-1 pb-1 text-[11px] font-medium uppercase tracking-wider text-ink-soft">Categories</p>
                {suggest.categories.map((c) => (
                  <Link key={c.slug} href={`/category/${c.slug}`} className="block rounded-lg px-2 py-1.5 text-sm text-ink hover:bg-bg">
                    {c.name}
                  </Link>
                ))}
              </div>
            )}
            {suggest.collections.length > 0 && (
              <div>
                <p className="px-1 pb-1 text-[11px] font-medium uppercase tracking-wider text-ink-soft">Collections</p>
                {suggest.collections.map((c) => (
                  <Link key={c.slug} href={`/collection/${c.slug}`} className="block rounded-lg px-2 py-1.5 text-sm text-ink hover:bg-bg">
                    {c.name}
                  </Link>
                ))}
              </div>
            )}
            <button onClick={() => onSubmit()} className="mt-2 w-full rounded-lg bg-primary py-2.5 text-xs font-semibold uppercase tracking-widest text-white hover:opacity-90">
              See all results for “{query}”
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function MobileSearchResults({ query, suggest, recent, onSubmit, onPick }: {
  query: string;
  suggest: Suggest | null;
  recent: string[];
  onSubmit: (term?: string) => void;
  onPick: (slug: string) => void;
}) {
  return (
    <div className="h-[calc(100%-3.5rem)] overflow-y-auto p-4">
      {!query && recent.length > 0 && (
        <div>
          <p className="pb-2 text-xs font-medium uppercase tracking-wider text-ink-soft">Recent searches</p>
          {recent.map((r) => (
            <button key={r} onClick={() => onSubmit(r)} className="block w-full py-2 text-left text-sm text-ink">
              {r}
            </button>
          ))}
        </div>
      )}
      {query && suggest && (
        <div className="space-y-4">
          {suggest.products.map((p) => (
            <button key={p.id} onClick={() => onPick(p.slug)} className="flex w-full items-center gap-3 text-left">
              <span className="h-14 w-11 shrink-0 overflow-hidden rounded bg-bg">
                {p.images[0] && <img src={p.images[0].url} alt="" className="h-full w-full object-cover" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm text-ink">{p.name}</span>
                <span className="text-xs text-primary">{formatINR(p.price)}</span>
              </span>
            </button>
          ))}
          <button onClick={() => onSubmit()} className="w-full rounded-lg bg-primary py-3 text-xs font-semibold uppercase tracking-widest text-white">
            See all results
          </button>
        </div>
      )}
      {query && suggest && suggest.products.length === 0 && (
        <p className="py-10 text-center text-sm text-ink-soft">No results for “{query}”</p>
      )}
    </div>
  );
}
