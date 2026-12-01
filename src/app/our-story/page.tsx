import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { CmsPage } from "@/components/storefront/cms-page";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const p = await prisma.page.findUnique({ where: { slug: "our-story" } });
  return { title: p?.seoTitle ?? "Our Story", description: p?.seoDescription ?? undefined };
}

export default function Page() {
  return <CmsPage slug="our-story" />;
}
