// Shared client-side types for cart & wishlist

export interface CartItem {
  productId: string;
  variantId?: string | null;
  slug: string;
  name: string;
  image: string;
  price: number; // selling price (INR)
  mrp: number;
  size?: string | null;
  color?: string | null;
  quantity: number;
  stock: number;
}

export interface WishlistItem {
  productId: string;
  slug: string;
  name: string;
  image: string;
  price: number;
  mrp: number;
}

export function getGuestId(): string {
  if (typeof window === "undefined") return "";
  let id = localStorage.getItem("roseva_guest_id");
  if (!id) {
    id = `g_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem("roseva_guest_id", id);
  }
  return id;
}
