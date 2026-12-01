"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div className="container-x flex min-h-[50vh] flex-col items-center justify-center py-20 text-center">
      <h1 className="font-heading text-2xl text-ink md:text-3xl">Something went wrong</h1>
      <p className="mt-3 max-w-sm text-sm text-ink-soft">An unexpected error occurred. Please try again.</p>
      <div className="mt-8 flex gap-3">
        <button onClick={reset} className="rounded-[var(--radius-btn)] bg-primary px-8 py-3 text-xs font-semibold uppercase tracking-widest text-white hover:opacity-90">Try Again</button>
        <Link href="/" className="rounded-[var(--radius-btn)] border border-black/15 px-8 py-3 text-xs font-semibold uppercase tracking-widest text-ink hover:border-primary">Go Home</Link>
      </div>
    </div>
  );
}
