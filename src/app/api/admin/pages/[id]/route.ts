import { prisma } from "@/lib/prisma";
import { adminRoute, ok, fail, logActivity, readJson } from "@/lib/admin-api";
import { Prisma } from "@prisma/client";

export const GET = adminRoute("pages", async (_req, _s, ctx) => {
  const { id } = await ctx.params;
  const page = await prisma.page.findFirst({
    where: { OR: [{ id }, { slug: id }] },
    include: { sections: { orderBy: { sortOrder: "asc" } } },
  });
  if (!page) return fail("Page not found", 404);
  return page;
});

export const PUT = adminRoute("pages", async (req, session, ctx) => {
  const { id } = await ctx.params;
  const b = await readJson(req);
  const data: Record<string, unknown> = {};
  for (const k of ["title","type","seoTitle","seoDescription","seoImage"]) {
    if (b[k] !== undefined) data[k] = b[k] === "" ? null : b[k];
  }
  if (b.slug !== undefined) {
    const slug = String(b.slug).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    const dup = await prisma.page.findFirst({ where: { slug, NOT: { id } } });
    if (dup) return fail("Slug already exists");
    data.slug = slug;
  }
  if (b.status !== undefined) data.status = b.status;
  if (b.showInFooter !== undefined) data.showInFooter = !!b.showInFooter;
  if (b.showInHeader !== undefined) data.showInHeader = !!b.showInHeader;

  // Section-level updates (array of full section objects) or individual ops
  if (Array.isArray(b.sections)) {
    const secs = b.sections as Record<string, unknown>[];
    await prisma.$transaction(async (tx) => {
      await tx.pageSection.deleteMany({ where: { pageId: id } });
      for (let i = 0; i < secs.length; i++) {
        const s = secs[i];
        await tx.pageSection.create({
          data: {
            pageId: id,
            type: String(s.type ?? "rich-text"),
            title: s.title ? String(s.title) : null,
            subtitle: s.subtitle ? String(s.subtitle) : null,
            content: (s.content ?? Prisma.JsonNull) as Prisma.InputJsonValue,
            bgColor: s.bgColor ? String(s.bgColor) : null,
            spacing: s.spacing ? String(s.spacing) : null,
            sortOrder: i,
            isVisible: s.isVisible !== false,
          },
        });
      }
    });
  }
  const page = await prisma.page.update({ where: { id }, data });
  void logActivity(session.adminId, "update", "page", id);
  return ok(page);
});

export const DELETE = adminRoute("pages", async (_req, session, ctx) => {
  const { id } = await ctx.params;
  const page = await prisma.page.findFirst({ where: { id } });
  if (page?.type === "system" || page?.slug === "home") return fail("System pages cannot be deleted");
  await prisma.page.delete({ where: { id } });
  void logActivity(session.adminId, "delete", "page", id);
  return ok({ deleted: true });
});
