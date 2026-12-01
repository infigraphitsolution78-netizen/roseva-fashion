import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Journal", description: "Style stories, fabric guides and styling inspiration from ROSÉVA." };

export default async function BlogPage() {
  const posts = await prisma.blogPost.findMany({
    where: { status: "published" },
    orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
  });
  return (
    <div className="container-x py-8 md:py-14">
      <div className="text-center">
        <p className="text-[11px] uppercase tracking-[0.3em] text-ink-soft">The ROSÉVA Journal</p>
        <h1 className="mt-2 font-heading text-[clamp(1.8rem,4vw,3rem)] font-medium text-ink">Style Stories</h1>
      </div>
      {posts.length === 0 ? (
        <p className="mt-16 text-center text-sm text-ink-soft">New stories coming soon.</p>
      ) : (
        <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((p) => (
            <Link key={p.id} href={`/blog/${p.slug}`} className="group">
              <div className="relative aspect-[16/10] overflow-hidden rounded-[var(--radius-card)] bg-surface">
                {p.image ? <Image src={p.image} alt={p.title} fill className="object-cover transition duration-500 group-hover:scale-105" sizes="(max-width:640px) 100vw, 33vw" /> : <div className="flex h-full items-center justify-center font-heading text-primary">ROSÉVA</div>}
              </div>
              <p className="mt-3 text-[11px] uppercase tracking-wider text-ink-soft">
                {p.author ?? "ROSÉVA Editorial"}{p.publishedAt ? ` · ${new Date(p.publishedAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}` : ""}
              </p>
              <h2 className="mt-1 font-heading text-lg leading-snug text-ink transition group-hover:text-primary">{p.title}</h2>
              {p.excerpt && <p className="mt-1.5 line-clamp-2 text-sm text-ink-soft">{p.excerpt}</p>}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
