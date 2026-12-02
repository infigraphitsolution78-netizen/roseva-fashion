import { revalidateTag, revalidatePath } from "next/cache";

const TAGS = ["settings", "nav", "catalog", "banners", "products", "pages", "blog"] as const;

const PATHS = [
  "/", "/shop", "/search", "/bag", "/wishlist", "/blog", "/lookbook",
  "/about", "/contact", "/faq", "/size-guide",
];

// Expire all storefront caches immediately after an admin mutation.
// Tag expiry clears unstable_cache entries; revalidatePath additionally
// purges route-level caches for the main storefront paths.
export function revalidateStorefront() {
  try {
    for (const tag of TAGS) revalidateTag(tag, { expire: 0 });
    for (const p of PATHS) revalidatePath(p);
  } catch (e) {
    console.error("[revalidate] failed:", e);
  }
}
