import { prisma } from "@/lib/prisma";
import { adminRoute, ok, fail, logActivity, readJson } from "@/lib/admin-api";

export const GET = adminRoute("pages", async () => {
  return prisma.page.findMany({
    orderBy: { createdAt: "asc" },
    include: { _count: { select: { sections: true } } },
  });
});

export const POST = adminRoute("pages", async (req, session) => {
  const b = await readJson(req);
  const title = String(b.title ?? "").trim();
  if (!title) return fail("Title is required");
  let slug = String(b.slug ?? title).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  if (!slug) slug = `page-${Date.now()}`;
  if (await prisma.page.findUnique({ where: { slug } })) return fail("Slug already exists");
  const page = await prisma.page.create({
    data: {
      title, slug,
      type: b.type ? String(b.type) : "custom",
      status: b.status === "published" ? "published" : "draft",
      showInFooter: !!b.showInFooter,
      showInHeader: !!b.showInHeader,
      seoImage: b.seoImage ? String(b.seoImage) : null,
      seoTitle: b.seoTitle ? String(b.seoTitle) : null,
      seoDescription: b.seoDescription ? String(b.seoDescription) : null,
    },
  });
  void logActivity(session.adminId, "create", "page", page.id);
  return ok(page);
});
