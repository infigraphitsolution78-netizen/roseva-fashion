import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { loadSite } from "@/lib/settings";

export async function SiteFooter() {
  const [site, footerNav, policyPages] = await Promise.all([
    loadSite(),
    prisma.navigationItem.findMany({
      where: { location: "footer", isActive: true, parentId: null },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.page.findMany({
      where: { showInFooter: true, status: "published" },
      select: { title: true, slug: true },
      orderBy: { title: "asc" },
    }),
  ]);

  const year = new Date().getFullYear();
  const copyright = (site.copyrightText || "© {year} ROSÉVA. All rights reserved.").replace("{year}", String(year));

  // Group footer links: seeded nav has flat list with sortOrder gaps (0-7 shop, 10+ help/policies)
  const shopLinks = footerNav.filter((n) => n.sortOrder < 10);
  const helpLinks = footerNav.filter((n) => n.sortOrder >= 10);

  return (
    <footer className="mt-16 border-t border-black/5 bg-[#2A1B22] text-[#E9D8DC]">
      <div className="container-x grid gap-10 py-14 md:grid-cols-4">
        <div>
          <p className="font-heading text-2xl tracking-[0.18em] text-white">{site.siteName || "ROSÉVA"}</p>
          <p className="mt-1 text-xs italic text-[#C9A0AC]">{site.tagline}</p>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-[#C9A0AC]">
            Elegant women&rsquo;s fashion designed in India. Free shipping over ₹999 · Easy 7-day returns · COD available.
          </p>
          <div className="mt-5 flex gap-4 text-xs">
            {site.instagram && <a href={site.instagram} target="_blank" rel="noreferrer" className="hover:text-white">Instagram</a>}
            {site.facebook && <a href={site.facebook} target="_blank" rel="noreferrer" className="hover:text-white">Facebook</a>}
            {site.pinterest && <a href={site.pinterest} target="_blank" rel="noreferrer" className="hover:text-white">Pinterest</a>}
          </div>
        </div>
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-[0.2em] text-white">Shop</h4>
          <ul className="mt-4 space-y-2.5 text-sm">
            {shopLinks.map((l) => (
              <li key={l.id}><Link href={l.url} className="text-[#C9A0AC] transition hover:text-white">{l.label}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-[0.2em] text-white">Help</h4>
          <ul className="mt-4 space-y-2.5 text-sm">
            {helpLinks.map((l) => (
              <li key={l.id}><Link href={l.url} className="text-[#C9A0AC] transition hover:text-white">{l.label}</Link></li>
            ))}
            {!helpLinks.length && policyPages.map((p) => (
              <li key={p.slug}><Link href={`/${p.slug}`} className="text-[#C9A0AC] transition hover:text-white">{p.title}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-[0.2em] text-white">Contact</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-[#C9A0AC]">
            <li>{site.email}</li>
            <li>{site.phone}</li>
            <li>{site.address}</li>
          </ul>
          {site.whatsappNumber && (
            <a
              href={`https://wa.me/${site.whatsappNumber.replace(/\D/g, "")}`}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-block rounded-[var(--radius-btn)] border border-[#C9A0AC]/40 px-4 py-2 text-xs font-medium uppercase tracking-widest text-white transition hover:bg-white/10"
            >
              WhatsApp Us
            </a>
          )}
        </div>
      </div>
      <div className="border-t border-white/10 py-5 text-center text-xs text-[#C9A0AC]/70">
        {copyright}
      </div>
    </footer>
  );
}
