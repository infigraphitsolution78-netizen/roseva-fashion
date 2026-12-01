import { prisma } from "@/lib/prisma";
import { adminRoute, ok, fail, logActivity, readJson } from "@/lib/admin-api";

export const GET = adminRoute("banners", async () => {
  return prisma.banner.findMany({ orderBy: [{ position: "asc" }, { sortOrder: "asc" }] });
});

export const POST = adminRoute("banners", async (req, session) => {
  const b = await readJson(req);
  if (!b.title && !b.image) return fail("Title or image required");
  const banner = await prisma.banner.create({
    data: {
      title: b.title ? String(b.title) : null,
      subtitle: b.subtitle ? String(b.subtitle) : null,
      image: b.image ? String(b.image) : null,
      mobileImage: b.mobileImage ? String(b.mobileImage) : null,
      link: b.link ? String(b.link) : null,
      linkText: b.linkText ? String(b.linkText) : null,
      position: String(b.position ?? "home-hero"),
      sortOrder: Number(b.sortOrder) || 0,
      isActive: b.isActive !== false,
    },
  });
  void logActivity(session.adminId, "create", "banner", banner.id);
  return ok(banner);
});
