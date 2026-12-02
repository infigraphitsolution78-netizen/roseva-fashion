import Link from "next/link";
import { loadSite } from "@/lib/settings";
import { cachedNavItems, cachedPages } from "@/lib/cached";
import { FooterAccordion, MobileNewsletter, type FooterSection } from "./footer-accordion";

export async function SiteFooter() {
  const [site, allNav, policyPages] = await Promise.all([
    loadSite(),
    cachedNavItems(),
    cachedPages({ showInFooter: true, status: "published" }).then((pages) =>
      pages.map((p) => ({ title: p.title, slug: p.slug }))
    ),
  ]);
  const footerNav = allNav.filter((n) => n.location === "footer" && !n.parentId);

  const year = new Date().getFullYear();
  const copyright = (site.copyrightText || "© {year} ROSÉVA. All rights reserved.").replace("{year}", String(year));

  // Group footer links: seeded nav has flat list with sortOrder gaps (0-7 shop, 10+ help/policies)
  const shopLinks = footerNav.filter((n) => n.sortOrder < 10);
  const helpLinks = footerNav.filter((n) => n.sortOrder >= 10);

  const mobileSections: FooterSection[] = [
    { title: "Shop", links: shopLinks.map((l) => ({ label: l.label, url: l.url })) },
    { title: "Customer Care", links: helpLinks.map((l) => ({ label: l.label, url: l.url })) },
    { title: "About ROSÉVA", links: [{ label: "Our Story", url: "/about" }, { label: "Lookbook", url: "/lookbook" }, { label: "Blog", url: "/blog" }, { label: "Size Guide", url: "/size-guide" }] },
    { title: "Policies", links: policyPages.map((p) => ({ label: p.title, url: `/${p.slug}` })) },
  ];

  return (
    <footer className="mt-16 border-t border-black/5 bg-[#2A1B22] text-[#E9D8DC]">
      {/* Mobile footer — compact editorial layout */}
      <div className="md:hidden">
        <div className="flex flex-col items-center px-6 pb-8 pt-10 text-center">
          <p className="font-heading text-[26px] font-semibold tracking-[0.2em] text-white">{site.siteName || "ROSÉVA"}</p>
          <p className="mt-1 text-[11px] italic tracking-wide text-[#C9A0AC]">{site.tagline || "Beautifully You."}</p>
          <p className="mt-3 max-w-[260px] text-[12px] leading-relaxed text-[#C9A0AC]">
            Elegant women&rsquo;s fashion designed in India — free shipping over ₹999, easy returns, COD available.
          </p>
          <div className="mt-4 flex items-center gap-5 text-[11px] font-medium uppercase tracking-[0.15em]">
            {site.instagram && <a href={site.instagram} target="_blank" rel="noreferrer" className="text-[#C9A0AC] hover:text-white">Instagram</a>}
            {site.facebook && <a href={site.facebook} target="_blank" rel="noreferrer" className="text-[#C9A0AC] hover:text-white">Facebook</a>}
            {site.pinterest && <a href={site.pinterest} target="_blank" rel="noreferrer" className="text-[#C9A0AC] hover:text-white">Pinterest</a>}
          </div>
        </div>
        <div className="border-t border-white/10 px-5">
          <FooterAccordion
            sections={mobileSections}
            contact={{ email: site.email, phone: site.phone, address: site.address, whatsapp: site.whatsappNumber }}
          />
        </div>
        <div className="border-t border-white/10">
          <MobileNewsletter />
        </div>
        <div className="border-t border-white/10 px-5 pb-24 pt-4 text-center text-[10.5px] text-[#C9A0AC]/70">
          {copyright}
        </div>
      </div>

      {/* Desktop footer */}
      <div className="container-x hidden grid-cols-4 gap-10 py-14 md:grid">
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
      <div className="hidden border-t border-white/10 py-5 text-center text-xs text-[#C9A0AC]/70 md:block">
        {copyright}
      </div>
    </footer>
  );
}
