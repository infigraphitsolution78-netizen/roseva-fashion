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
import type { CartItem } from "@/lib/cart-types";

const CART_KEY = "roseva_cart";
const OPEN_KEY = "roseva_cart_open";

interface CartContextValue {
  items: CartItem[];
  isOpen: boolean;
  count: number;
  subtotal: number;
  openCart: () => void;
  closeCart: () => void;
  addItem: (item: Omit<CartItem, "quantity"> & { quantity?: number }) => void;
  removeItem: (productId: string, variantId?: string | null, size?: string | null, color?: string | null) => void;
  updateQty: (productId: string, quantity: number, variantId?: string | null, size?: string | null, color?: string | null) => void;
  clearCart: () => void;
  hydrated: boolean;
}

const CartContext = createContext<CartContextValue | null>(null);

function matchItem(i: CartItem, productId: string, variantId?: string | null, size?: string | null, color?: string | null) {
  return (
    i.productId === productId &&
    (i.variantId ?? null) === (variantId ?? null) &&
    (i.size ?? null) === (size ?? null) &&
    (i.color ?? null) === (color ?? null)
  );
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const raw = localStorage.getItem(CART_KEY);
        if (raw) setItems(JSON.parse(raw));
        if (localStorage.getItem(OPEN_KEY) === "1") setIsOpen(true);
      } catch {}
      setHydrated(true);
    }, 0);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (hydrated) localStorage.setItem(CART_KEY, JSON.stringify(items));
  }, [items, hydrated]);

  const openCart = useCallback(() => {
    setIsOpen(true);
    localStorage.setItem(OPEN_KEY, "1");
  }, []);
  const closeCart = useCallback(() => {
    setIsOpen(false);
    localStorage.removeItem(OPEN_KEY);
  }, []);

  const addItem = useCallback(
    (item: Omit<CartItem, "quantity"> & { quantity?: number }) => {
      setItems((prev) => {
        const qty = item.quantity ?? 1;
        const idx = prev.findIndex((i) => matchItem(i, item.productId, item.variantId, item.size, item.color));
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = { ...next[idx], quantity: Math.min(next[idx].quantity + qty, next[idx].stock || 99) };
          return next;
        }
        return [...prev, { ...item, quantity: Math.min(qty, item.stock || 99) } as CartItem];
      });
      openCart();
    },
    [openCart]
  );

  const removeItem = useCallback((productId: string, variantId?: string | null, size?: string | null, color?: string | null) => {
    setItems((prev) => prev.filter((i) => !matchItem(i, productId, variantId, size, color)));
  }, []);

  const updateQty = useCallback(
    (productId: string, quantity: number, variantId?: string | null, size?: string | null, color?: string | null) => {
      setItems((prev) =>
        quantity <= 0
          ? prev.filter((i) => !matchItem(i, productId, variantId, size, color))
          : prev.map((i) =>
              matchItem(i, productId, variantId, size, color)
                ? { ...i, quantity: Math.min(quantity, i.stock || 99) }
                : i
            )
      );
    },
    []
  );

  const clearCart = useCallback(() => setItems([]), []);

  const count = useMemo(() => items.reduce((s, i) => s + i.quantity, 0), [items]);
  const subtotal = useMemo(() => items.reduce((s, i) => s + i.price * i.quantity, 0), [items]);

  const value = useMemo(
    () => ({ items, isOpen, count, subtotal, openCart, closeCart, addItem, removeItem, updateQty, clearCart, hydrated }),
    [items, isOpen, count, subtotal, openCart, closeCart, addItem, removeItem, updateQty, clearCart, hydrated]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
