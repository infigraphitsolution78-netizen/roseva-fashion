"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard, Package, FolderTree, Layers, Boxes, ShoppingCart, Users,
  Ticket, Image as ImageIcon, Star, FileText, Newspaper, Ruler, Truck,
  CreditCard, Palette, Search as SearchIcon, Settings, Mail, Users2,
  Shield, ScrollText, Menu, X, LogOut, ExternalLink, Images,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV: { group: string; items: { href: string; label: string; icon: ReactNode; perm?: string }[] }[] = [
  { group: "Overview", items: [
    { href: "/admin/dashboard", label: "Dashboard", icon: <LayoutDashboard size={16} />, perm: "dashboard" },
  ]},
  { group: "Catalog", items: [
    { href: "/admin/products", label: "Products", icon: <Package size={16} />, perm: "products" },
    { href: "/admin/categories", label: "Categories", icon: <FolderTree size={16} />, perm: "categories" },
    { href: "/admin/collections", label: "Collections", icon: <Layers size={16} />, perm: "collections" },
    { href: "/admin/inventory", label: "Inventory", icon: <Boxes size={16} />, perm: "inventory" },
  ]},
  { group: "Sales", items: [
    { href: "/admin/orders", label: "Orders", icon: <ShoppingCart size={16} />, perm: "orders" },
    { href: "/admin/customers", label: "Customers", icon: <Users size={16} />, perm: "customers" },
    { href: "/admin/coupons", label: "Coupons & Offers", icon: <Ticket size={16} />, perm: "coupons" },
  ]},
  { group: "Content", items: [
    { href: "/admin/homepage", label: "Homepage Builder", icon: <LayoutDashboard size={16} />, perm: "homepage" },
    { href: "/admin/pages", label: "Page Builder", icon: <FileText size={16} />, perm: "pages" },
    { href: "/admin/navigation", label: "Navigation", icon: <Menu size={16} />, perm: "navigation" },
    { href: "/admin/banners", label: "Banners", icon: <ImageIcon size={16} />, perm: "banners" },
    { href: "/admin/media", label: "Media Library", icon: <Images size={16} />, perm: "media" },
    { href: "/admin/reviews", label: "Reviews", icon: <Star size={16} />, perm: "reviews" },
    { href: "/admin/blog", label: "Blog", icon: <Newspaper size={16} />, perm: "blog" },
    { href: "/admin/lookbook", label: "Lookbook", icon: <ImageIcon size={16} />, perm: "lookbook" },
    { href: "/admin/size-guides", label: "Size Guides", icon: <Ruler size={16} />, perm: "sizeguides" },
  ]},
  { group: "Settings", items: [
    { href: "/admin/shipping", label: "Shipping", icon: <Truck size={16} />, perm: "shipping" },
    { href: "/admin/payments", label: "Payments", icon: <CreditCard size={16} />, perm: "payments" },
    { href: "/admin/theme", label: "Theme Customizer", icon: <Palette size={16} />, perm: "theme" },
    { href: "/admin/seo", label: "SEO", icon: <SearchIcon size={16} />, perm: "seo" },
    { href: "/admin/settings", label: "Website Settings", icon: <Settings size={16} />, perm: "settings" },
  ]},
  { group: "System", items: [
    { href: "/admin/enquiries", label: "Enquiries", icon: <Mail size={16} />, perm: "enquiries" },
    { href: "/admin/subscribers", label: "Subscribers", icon: <Users2 size={16} />, perm: "subscribers" },
    { href: "/admin/admins", label: "Admin Users", icon: <Shield size={16} />, perm: "admins" },
    { href: "/admin/roles", label: "Roles", icon: <Shield size={16} />, perm: "roles" },
    { href: "/admin/logs", label: "Activity Logs", icon: <ScrollText size={16} />, perm: "logs" },
  ]},
];

interface CatNode { id: string; name: string; slug: string; parentId: string | null; children: { id: string; name: string; slug: string }[] }

export function AdminShell({ admin, permissions, children }: { admin: { name: string; email: string; role: string }; permissions: string[]; children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [categories, setCategories] = useState<CatNode[]>([]);
  const [catOpen, setCatOpen] = useState<Record<string, boolean>>({});
  const can = (p?: string) => !p || permissions.includes(p) || permissions.includes("*");

  useEffect(() => {
    fetch("/api/admin/categories", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => { if (d?.success) setCategories(d.data ?? []); })
      .catch(() => {});
  }, []);

  const logout = async () => {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  const sidebar = (
    <div className="flex h-full flex-col bg-[#2A1620] text-white/80">
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
        <Link href="/admin/dashboard" className="font-heading text-lg tracking-[0.15em] text-white">ROSÉVA</Link>
        <button className="lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu"><X size={18} /></button>
      </div>
      <nav className="flex-1 overflow-y-auto px-3 py-4">
        {NAV.map((g) => {
          const items = g.items.filter((i) => can(i.perm));
          if (!items.length) return null;
          return (
            <div key={g.group} className="mb-4">
              <p className="mb-1 px-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/40">{g.group}</p>
              {items.map((i) => {
                const active = pathname === i.href || pathname.startsWith(i.href + "/");
                const link = (
                  <Link key={i.href} href={i.href} onClick={() => setOpen(false)}
                    className={cn("mb-0.5 flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] transition", active ? "bg-white/10 font-medium text-white" : "hover:bg-white/5 hover:text-white")}>
                    {i.icon}{i.label}
                  </Link>
                );
                // Expandable category list under Products
                if (i.href === "/admin/products" && categories.length) {
                  const parents = categories.filter((c) => !c.parentId);
                  const catPath = "/admin/products/category/";
                  return (
                    <div key={i.href}>
                      {link}
                      <div className="ml-4 border-l border-white/10 pl-2">
                        <Link href="/admin/products" onClick={() => setOpen(false)} className="mb-0.5 block rounded-lg px-2.5 py-1.5 text-[12px] text-white/50 hover:text-white">All Products</Link>
                        {parents.map((c) => {
                          const href = `${catPath}${c.slug}`;
                          const cActive = pathname.startsWith(href);
                          const expanded = catOpen[c.id] ?? cActive;
                          return (
                            <div key={c.id}>
                              <div className="flex items-center">
                                {c.children.length > 0 && (
                                  <button onClick={() => setCatOpen((s) => ({ ...s, [c.id]: !expanded }))} className="p-1 text-white/40 hover:text-white" aria-label="Toggle">
                                    {expanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                                  </button>
                                )}
                                <Link href={href} onClick={() => setOpen(false)}
                                  className={cn("flex-1 rounded-lg px-1.5 py-1.5 text-[12px] transition", cActive ? "font-medium text-white" : "text-white/60 hover:text-white")}>
                                  {c.name}
                                </Link>
                              </div>
                              {expanded && c.children.map((ch) => (
                                <Link key={ch.id} href={`${catPath}${ch.slug}`} onClick={() => setOpen(false)}
                                  className={cn("block rounded-lg py-1 pl-7 pr-2 text-[11.5px] transition", pathname.startsWith(`${catPath}${ch.slug}`) ? "font-medium text-white" : "text-white/45 hover:text-white")}>
                                  {ch.name}
                                </Link>
                              ))}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                }
                return link;
              })}
            </div>
          );
        })}
      </nav>
      <div className="border-t border-white/10 p-3">
        <Link href="/" target="_blank" className="mb-1 flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] hover:bg-white/5">
          <ExternalLink size={16} /> View Storefront
        </Link>
        <button onClick={logout} className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] text-red-300 hover:bg-red-900/30">
          <LogOut size={16} /> Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F3EF]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 lg:block">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64">{sidebar}</aside>
        </div>
      )}
      <div className="lg:pl-60">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-black/5 bg-white/90 px-4 backdrop-blur lg:px-6">
          <button className="flex h-9 w-9 items-center justify-center rounded-md hover:bg-black/5 lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu size={18} /></button>
          <div className="hidden lg:block" />
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-sm font-medium text-ink">{admin.name}</p>
              <p className="text-[11px] text-ink-soft">{admin.role}</p>
            </div>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#78364D] font-heading text-sm text-white">{admin.name.slice(0, 1).toUpperCase()}</span>
          </div>
        </header>
        <main className="p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
