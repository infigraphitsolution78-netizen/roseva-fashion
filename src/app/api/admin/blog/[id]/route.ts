import { prisma } from "@/lib/prisma";
import { adminRoute, ok, fail, logActivity, readJson } from "@/lib/admin-api";

export const PUT = adminRoute("blog", async (req, session, ctx) => {
  const { id } = await ctx.params;
  const b = await readJson(req);
  const data: Record<string, unknown> = {};
  for (const k of ["title","excerpt","content","image","author","seoTitle","seoDescription"]) {
    if (b[k] !== undefined) data[k] = b[k] === "" ? null : b[k];
  }
  if (b.slug !== undefined) {
    const slug = String(b.slug).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    const dup = await prisma.blogPost.findFirst({ where: { slug, NOT: { id } } });
    if (dup) return fail("Slug already exists");
    data.slug = slug;
  }
  if (b.status !== undefined) {
    data.status = b.status;
    const existing = await prisma.blogPost.findUnique({ where: { id }, select: { publishedAt: true } });
    if (b.status === "published" && !existing?.publishedAt) data.publishedAt = new Date();
  }
  const post = await prisma.blogPost.update({ where: { id }, data });
  void logActivity(session.adminId, "update", "blog", id);
  return ok(post);
});

export const DELETE = adminRoute("blog", async (_req, session, ctx) => {
  const { id } = await ctx.params;
  await prisma.blogPost.delete({ where: { id } });
  void logActivity(session.adminId, "delete", "blog", id);
  return ok({ deleted: true });
});
