import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = await prisma.blogPost.findUnique({ where: { slug } });
  if (!p) return {};
  return { title: p.seoTitle ?? p.title, description: p.seoDescription ?? p.excerpt ?? undefined, openGraph: { images: p.image ? [p.image] : undefined } };
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await prisma.blogPost.findFirst({ where: { slug, status: "published" } });
  if (!post) notFound();
  const related = await prisma.blogPost.findMany({
    where: { status: "published", id: { not: post.id } },
    orderBy: { createdAt: "desc" }, take: 3,
  });
  return (
    <article className="container-x py-8 md:py-14">
      <div className="mx-auto max-w-3xl">
        <Link href="/blog" className="text-[11px] uppercase tracking-[0.2em] text-primary hover:underline">← Journal</Link>
        <h1 className="mt-4 font-heading text-[clamp(1.7rem,4vw,2.8rem)] font-medium leading-tight text-ink">{post.title}</h1>
        <p className="mt-3 text-xs uppercase tracking-wider text-ink-soft">
          {post.author ?? "ROSÉVA Editorial"}{post.publishedAt ? ` · ${new Date(post.publishedAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}` : ""}
        </p>
        {post.image && (
          <div className="relative mt-8 aspect-[16/9] overflow-hidden rounded-[var(--radius-card)] bg-surface">
            <Image src={post.image} alt={post.title} fill priority className="object-cover" sizes="(max-width:768px) 100vw, 768px" />
          </div>
        )}
        {post.content && (
          <div className="prose-roseva mt-8 text-[15px] leading-relaxed text-ink-soft [&_h2]:mb-3 [&_h2]:mt-8 [&_h2]:font-heading [&_h2]:text-2xl [&_h2]:text-ink [&_h3]:mb-2 [&_h3]:mt-6 [&_h3]:font-heading [&_h3]:text-xl [&_h3]:text-ink [&_p]:mb-4 [&_ul]:mb-4 [&_ul]:list-disc [&_ul]:pl-6 [&_a]:text-primary [&_a]:underline" dangerouslySetInnerHTML={{ __html: post.content }} />
        )}
      </div>
      {related.length > 0 && (
        <div className="mx-auto mt-16 max-w-5xl border-t border-black/5 pt-10">
          <h2 className="font-heading text-xl text-ink">More Stories</h2>
          <div className="mt-6 grid gap-8 sm:grid-cols-3">
            {related.map((p) => (
              <Link key={p.id} href={`/blog/${p.slug}`} className="group">
                <div className="relative aspect-[16/10] overflow-hidden rounded-[var(--radius-card)] bg-surface">
                  {p.image && <Image src={p.image} alt={p.title} fill className="object-cover transition duration-500 group-hover:scale-105" sizes="(max-width:640px) 100vw, 33vw" />}
                </div>
                <h3 className="mt-3 font-heading text-base leading-snug text-ink group-hover:text-primary">{p.title}</h3>
              </Link>
            ))}
          </div>
        </div>
      )}
    </article>
  );
}
