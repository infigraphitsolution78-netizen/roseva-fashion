import Link from "next/link";
import { SearchX } from "lucide-react";

export default function NotFound() {
  return (
    <div className="container-x flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <SearchX size={56} className="text-primary/60" />
      <p className="mt-6 font-heading text-[clamp(3rem,10vw,6rem)] font-medium leading-none text-primary/30">404</p>
      <h1 className="mt-2 font-heading text-2xl text-ink md:text-3xl">This page has wandered off</h1>
      <p className="mt-3 max-w-sm text-sm text-ink-soft">The page you&rsquo;re looking for doesn&rsquo;t exist or has been moved.</p>
      <div className="mt-8 flex gap-3">
        <Link href="/" className="rounded-[var(--radius-btn)] bg-primary px-8 py-3 text-xs font-semibold uppercase tracking-widest text-white hover:opacity-90">Go Home</Link>
        <Link href="/shop" className="rounded-[var(--radius-btn)] border border-black/15 px-8 py-3 text-xs font-semibold uppercase tracking-widest text-ink hover:border-primary hover:text-primary">Shop All</Link>
      </div>
    </div>
  );
}
