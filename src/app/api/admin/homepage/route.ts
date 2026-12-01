import { prisma } from "@/lib/prisma";
import { adminRoute, ok, logActivity, readJson } from "@/lib/admin-api";
import { Prisma } from "@prisma/client";

export const GET = adminRoute("homepage", async () => {
  return prisma.pageSection.findMany({
    where: { page: { slug: "home" } },
    orderBy: { sortOrder: "asc" },
  });
});

export const PUT = adminRoute("homepage", async (req, session) => {
  const b = await readJson(req);
  const home = await prisma.page.upsert({
    where: { slug: "home" },
    update: {},
    create: { title: "Home", slug: "home", type: "home", status: "published" },
  });
  const sections = Array.isArray(b.sections) ? b.sections : [];
  await prisma.$transaction(async (tx) => {
    await tx.pageSection.deleteMany({ where: { pageId: home.id } });
    for (let i = 0; i < sections.length; i++) {
      const s = sections[i] as Record<string, unknown>;
      await tx.pageSection.create({
        data: {
          pageId: home.id,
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
  void logActivity(session.adminId, "update", "homepage", home.id);
  return ok({ saved: sections.length });
});
