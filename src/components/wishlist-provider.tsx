"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { getGuestId, type WishlistItem } from "@/lib/cart-types";

const KEY = "roseva_wishlist";

interface WishlistContextValue {
  items: WishlistItem[];
  ids: Set<string>;
  count: number;
  hydrated: boolean;
  toggle: (item: WishlistItem) => void;
  remove: (productId: string) => void;
  has: (productId: string) => boolean;
  moveAllToCart: () => WishlistItem[];
  clear: () => void;
}

const WishlistContext = createContext<WishlistContextValue | null>(null);

export function WishlistProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const raw = localStorage.getItem(KEY);
        if (raw) setItems(JSON.parse(raw));
      } catch {}
      setHydrated(true);
    }, 0);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(KEY, JSON.stringify(items));
    // Best-effort server sync for guest persistence
    const guestId = getGuestId();
    fetch("/api/wishlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ guestId, items: items.map((i) => i.productId) }),
    }).catch(() => {});
  }, [items, hydrated]);

  const ids = useMemo(() => new Set(items.map((i) => i.productId)), [items]);

  const has = useCallback((id: string) => ids.has(id), [ids]);

  const toggle = useCallback((item: WishlistItem) => {
    setItems((prev) =>
      prev.some((i) => i.productId === item.productId)
        ? prev.filter((i) => i.productId !== item.productId)
        : [...prev, item]
    );
  }, []);

  const remove = useCallback((productId: string) => {
    setItems((prev) => prev.filter((i) => i.productId !== productId));
  }, []);

  const moveAllToCart = useCallback(() => {
    const copy = items;
    setItems([]);
    return copy;
  }, [items]);

  const clear = useCallback(() => setItems([]), []);

  const value = useMemo(
    () => ({ items, ids, count: items.length, hydrated, toggle, remove, has, moveAllToCart, clear }),
    [items, ids, hydrated, toggle, remove, has, moveAllToCart, clear]
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error("useWishlist must be used within WishlistProvider");
  return ctx;
}
