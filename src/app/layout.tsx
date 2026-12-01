import type { Metadata } from "next";
import { headers } from "next/headers";
import { Playfair_Display, DM_Sans } from "next/font/google";
import "./globals.css";
import { loadSite, loadTheme, themeToCssVars } from "@/lib/settings";
import { CartProvider } from "@/components/cart-provider";
import { WishlistProvider } from "@/components/wishlist-provider";
import { SiteHeader } from "@/components/storefront/header";
import { SiteFooter } from "@/components/storefront/footer";
import { CartDrawer } from "@/components/storefront/cart-drawer";
import { MobileBottomNav } from "@/components/storefront/mobile-bottom-nav";

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
});
const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dmsans",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const [site, theme] = await Promise.all([loadSite(), loadTheme()]);
  return {
    title: {
      default: `${site.siteName || "ROSÉVA"} — ${site.tagline || "Beautifully You."}`,
      template: `%s | ${site.siteName || "ROSÉVA"}`,
    },
    description:
      "Premium women's fashion — kurtas, dresses, co-ord sets, ethnic and western wear. Beautifully You.",
    icons: site.favicon ? { icon: site.favicon } : undefined,
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [site, theme, h] = await Promise.all([loadSite(), loadTheme(), headers()]);
  const isAdmin = h.get("x-pathname")?.startsWith("/admin") ?? false;
  const vars = themeToCssVars(theme);
  // Prefer next/font-loaded families when they match the configured names
  const style = {
    ...vars,
    "--font-heading": theme.headingFont === "Playfair Display"
      ? "var(--font-playfair), Georgia, serif"
      : `'${theme.headingFont}', Georgia, serif`,
    "--font-body": theme.bodyFont === "DM Sans"
      ? "var(--font-dmsans), system-ui, sans-serif"
      : `'${theme.bodyFont}', system-ui, sans-serif`,
  } as React.CSSProperties;

  return (
    <html lang="en" className={`${playfair.variable} ${dmSans.variable}`} style={style}>
      <body className="flex min-h-screen flex-col font-body">
        {isAdmin ? (
          children
        ) : (
          <CartProvider>
            <WishlistProvider>
              <SiteHeader />
              <main className="flex-1 pb-16 md:pb-0">{children}</main>
              <SiteFooter />
              <CartDrawer />
              <MobileBottomNav />
            </WishlistProvider>
          </CartProvider>
        )}
      </body>
    </html>
  );
}
