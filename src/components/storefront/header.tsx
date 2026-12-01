import { prisma } from "@/lib/prisma";
import { loadSite, loadTheme } from "@/lib/settings";
import { HeaderClient } from "./header-client";

export async function SiteHeader() {
  const [site, theme, navItems] = await Promise.all([
    loadSite(),
    loadTheme(),
    prisma.navigationItem.findMany({
      where: { location: { in: ["header", "mobile"] }, isActive: true },
      orderBy: { sortOrder: "asc" },
      include: { children: { where: { isActive: true }, orderBy: { sortOrder: "asc" } } },
    }),
  ]);

  const nav = navItems
    .filter((n) => !n.parentId)
    .map((n) => ({
      label: n.label,
      url: n.url,
      children: n.children.map((c) => ({ label: c.label, url: c.url })),
    }));

  return (
    <HeaderClient
      site={site}
      theme={theme}
      nav={nav}
      announcementText={site.announcementText}
      announcementLink={site.announcementLink}
    />
  );
}
