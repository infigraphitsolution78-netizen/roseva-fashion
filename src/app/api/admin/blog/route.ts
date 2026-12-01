import { prisma } from "@/lib/prisma";
import { adminRoute, ok, fail, logActivity, readJson } from "@/lib/admin-api";

export const GET = adminRoute("blog", async () => {
  return prisma.blogPost.findMany({ orderBy: { createdAt: "desc" } });
});

export const POST = adminRoute("blog", async (req, session) => {
  const b = await readJson(req);
  const title = String(b.title ?? "").trim();
  if (!title) return fail("Title is required");
  let slug = String(b.slug ?? title).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  if (!slug) slug = `post-${Date.now()}`;
  if (await prisma.blogPost.findUnique({ where: { slug } })) return fail("Slug already exists");
  const post = await prisma.blogPost.create({
    data: {
      title, slug,
      excerpt: b.excerpt ? String(b.excerpt) : null,
      content: b.content ? String(b.content) : null,
      image: b.image ? String(b.image) : null,
      author: b.author ? String(b.author) : null,
      status: b.status === "published" ? "published" : "draft",
      publishedAt: b.status === "published" ? new Date() : null,
      seoTitle: b.seoTitle ? String(b.seoTitle) : null,
      seoDescription: b.seoDescription ? String(b.seoDescription) : null,
    },
  });
  void logActivity(session.adminId, "create", "blog", post.id);
  return ok(post);
});
