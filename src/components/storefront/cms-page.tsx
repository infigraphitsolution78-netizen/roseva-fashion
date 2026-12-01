import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { SectionRenderer, type SectionData } from "@/components/sections/renderer";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = await prisma.page.findUnique({ where: { slug } });
  if (!page) return {};
  return {
    title: page.seoTitle ?? page.title,
    description: page.seoDescription ?? undefined,
    openGraph: { images: page.seoImage ? [page.seoImage] : undefined },
  };
}

export const dynamic = "force-dynamic";

// Generic renderer for CMS-managed pages (about, contact, policies, etc.)
export async function CmsPage({ slug, fallbackTitle }: { slug: string; fallbackTitle?: string }) {
  const page = await prisma.page.findFirst({
    where: { slug, status: "published" },
    include: { sections: { orderBy: { sortOrder: "asc" } } },
  });
  if (!page && fallbackTitle) {
    return (
      <div className="container-x py-16">
        <h1 className="font-heading text-3xl text-ink">{fallbackTitle}</h1>
      </div>
    );
  }
  if (!page) notFound();
  return (
    <>
      <div className="container-x pb-2 pt-10 md:pt-14">
        <h1 className="font-heading text-3xl font-medium text-ink md:text-4xl">{page.title}</h1>
      </div>
      {page.sections.filter((s) => s.isVisible).map((s) => (
        <SectionRenderer key={s.id} section={s as SectionData} />
      ))}
    </>
  );
}
