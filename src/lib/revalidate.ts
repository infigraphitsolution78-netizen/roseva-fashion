import { revalidateTag } from "next/cache";

const TAGS = ["settings", "nav", "catalog", "banners", "products", "pages", "blog"] as const;

// Expire all storefront caches immediately after an admin mutation.
export function revalidateStorefront() {
  try {
    for (const tag of TAGS) revalidateTag(tag, { expire: 0 });
  } catch {
    // revalidateTag unavailable outside request scope — ignore
  }
}
