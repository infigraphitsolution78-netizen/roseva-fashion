import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import { SectionRenderer, type SectionData } from "@/components/sections/renderer";
import { loadSeo } from "@/lib/settings";

export async function generateMetadata() {
  const seo = await loadSeo();
  return {
    title: seo.metaTitle,
    description: seo.metaDescription,
    openGraph: { images: seo.ogImage ? [seo.ogImage] : undefined },
  };
}

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const page = await prisma.page.findUnique({
    where: { slug: "home" },
    include: {
      sections: {
        where: { isVisible: true },
        orderBy: { sortOrder: "asc" },
      },
    },
  });

  if (!page) {
    return (
      <div className="container-x flex min-h-[60vh] items-center justify-center">
        <p className="font-heading text-2xl text-ink-soft">Welcome to ROSÉVA</p>
      </div>
    );
  }

  return (
    <>
      {page.sections.map((s) => (
        <Suspense key={s.id} fallback={<SectionSkeleton />}>
          <SectionRenderer section={s as SectionData} />
        </Suspense>
      ))}
    </>
  );
}

function SectionSkeleton() {
  return <div className="py-10 md:py-14"><div className="container-x h-40 animate-pulse rounded-xl bg-black/[0.03] md:h-56" /></div>;
}
