"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, LayoutGrid, Search, Heart, ShoppingBag } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCart } from "@/components/cart-provider";
import { useWishlist } from "@/components/wishlist-provider";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function MobileBottomNav() {
  const pathname = usePathname();
  const { count: cartCount, openCart } = useCart();
  const { count: wishCount } = useWishlist();
  const [searchOpen, setSearchOpen] = useState(false);
  const [q, setQ] = useState("");
  const router = useRouter();

  const hideOn = ["/admin", "/checkout", "/bag"].some((p) => pathname.startsWith(p));
  if (hideOn) return null;

  const items = [
    { label: "Home", icon: Home, href: "/", active: pathname === "/" },
    { label: "Categories", icon: LayoutGrid, href: "/shop", active: pathname.startsWith("/shop") || pathname.startsWith("/category") },
  ];

  return (
    <>
      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-black/5 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        <div className="grid grid-cols-5">
          {items.map((it) => (
            <Link key={it.label} href={it.href} className={cn("flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium", it.active ? "text-primary" : "text-ink-soft")}>
              <it.icon size={20} />
              {it.label}
            </Link>
          ))}
          <button onClick={() => setSearchOpen(true)} className="flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium text-ink-soft">
            <Search size={20} />
            Search
          </button>
          <Link href="/wishlist" className={cn("relative flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium", pathname === "/wishlist" ? "text-primary" : "text-ink-soft")}>
            <Heart size={20} />
            Wishlist
            {wishCount > 0 && <span className="absolute right-4 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold text-white">{wishCount}</span>}
          </Link>
          <button onClick={openCart} className={cn("relative flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium", pathname === "/bag" ? "text-primary" : "text-ink-soft")}>
            <ShoppingBag size={20} />
            Bag
            {cartCount > 0 && <span className="absolute right-4 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold text-white">{cartCount}</span>}
          </button>
        </div>
      </nav>

      {searchOpen && (
        <div className="fixed inset-0 z-[85] bg-white">
          <div className="flex h-14 items-center gap-2 border-b border-black/5 px-4">
            <input
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && q.trim()) { setSearchOpen(false); router.push(`/search?q=${encodeURIComponent(q.trim())}`); } }}
              placeholder="Search ROSÉVA…"
              className="h-full flex-1 bg-transparent text-[15px] outline-none"
            />
            <button onClick={() => setSearchOpen(false)} className="text-sm text-primary">Cancel</button>
          </div>
        </div>
      )}
    </>
  );
}
