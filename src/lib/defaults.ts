// Default settings for the ROSÉVA storefront.
// These are seeded into the `Setting` table (group -> key/value).
// Admin changes are stored in the DB and override these at runtime.

export const DEFAULT_THEME = {
  primaryColor: "#78364D",
  secondaryColor: "#E8B4C3",
  accentColor: "#D6B98C",
  backgroundColor: "#FFF9F3",
  surfaceColor: "#FFFFFF",
  textColor: "#292329",
  secondaryTextColor: "#986779",
  headingFont: "Playfair Display",
  bodyFont: "DM Sans",
  logoText: "ROSÉVA",
  tagline: "Beautifully You.",
  buttonRadius: "4px",
  cardRadius: "8px",
  containerWidth: "1280px",
  headerStyle: "light", // light | dark
  announcementBg: "#78364D",
  announcementText: "#FFFFFF",
};

export const DEFAULT_SITE = {
  siteName: "ROSÉVA",
  tagline: "Beautifully You.",
  logo: "",
  mobileLogo: "",
  favicon: "",
  announcementText: "Complimentary shipping on orders above ₹999 — use code ROSÉVA10 for 10% off",
  announcementLink: "/shop",
  whatsappNumber: "919999999999",
  email: "care@roseva.in",
  phone: "+91 98765 43210",
  address: "Mumbai, Maharashtra, India",
  instagram: "https://instagram.com/roseva",
  facebook: "",
  pinterest: "",
  copyrightText: "© {year} ROSÉVA. All rights reserved.",
  currency: "INR",
};

export const DEFAULT_SHIPPING = {
  charge: 79,
  freeAbove: 999,
  codEnabled: true,
  codCharge: 0,
  estimatedDelivery: "Delivery in 4–7 business days",
  returnDays: 7,
  returnEligible: true,
};

export const DEFAULT_PAYMENT = {
  codEnabled: true,
  onlineEnabled: false, // stays disabled until gateway credentials are configured
  onlineProvider: "",
};

export const DEFAULT_SEO = {
  metaTitle: "ROSÉVA — Women's Fashion | Beautifully You.",
  metaDescription:
    "Discover elegant women's fashion at ROSÉVA — kurtas, dresses, co-ord sets, ethnic and western wear crafted for the modern woman.",
  ogImage: "",
};

export interface SettingSeed {
  group: string;
  key: string;
  value: unknown;
}

export function defaultSettings(): SettingSeed[] {
  const out: SettingSeed[] = [];
  for (const [key, value] of Object.entries(DEFAULT_THEME))
    out.push({ group: "theme", key: `theme.${key}`, value });
  for (const [key, value] of Object.entries(DEFAULT_SITE))
    out.push({ group: "site", key: `site.${key}`, value });
  for (const [key, value] of Object.entries(DEFAULT_SHIPPING))
    out.push({ group: "shipping", key: `shipping.${key}`, value });
  for (const [key, value] of Object.entries(DEFAULT_PAYMENT))
    out.push({ group: "payment", key: `payment.${key}`, value });
  for (const [key, value] of Object.entries(DEFAULT_SEO))
    out.push({ group: "seo", key: `seo.${key}`, value });
  return out;
}
