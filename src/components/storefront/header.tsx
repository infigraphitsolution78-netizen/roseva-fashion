import { loadSite, loadTheme } from "@/lib/settings";
import { cachedNavItems } from "@/lib/cached";
import { HeaderClient } from "./header-client";

export async function SiteHeader() {
  const [site, theme, navItems] = await Promise.all([
    loadSite(),
    loadTheme(),
    cachedNavItems().then((items) =>
      items.filter((n) => ["header", "mobile"].includes(n.location))
    ),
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
