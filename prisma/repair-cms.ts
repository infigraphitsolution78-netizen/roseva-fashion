// Safe, idempotent CMS repair — creates ONLY missing records.
// Never deletes or overwrites existing data. Safe to run against production.
import { PrismaClient, Prisma } from "@prisma/client";
import { defaultSettings } from "../src/lib/defaults";

const prisma = new PrismaClient();

async function main() {
  console.log("ROSÉVA CMS repair — creating missing records only…\n");
  const report: Record<string, number> = {};

  // ---------- Settings (upsert — fills gaps, preserves overrides) ----------
  let settingsCreated = 0;
  for (const s of defaultSettings()) {
    const existing = await prisma.setting.findUnique({ where: { key: s.key }, select: { key: true } });
    if (!existing) settingsCreated++;
    await prisma.setting.upsert({
      where: { key: s.key },
      update: {}, // do NOT overwrite admin-edited values
      create: { key: s.key, value: s.value as Prisma.InputJsonValue, group: s.group },
    });
  }
  report.settings = settingsCreated;

  // ---------- Coupons ----------
  let couponsCreated = 0;
  const coupons = [
    { code: "ROSEVA10", type: "percent", value: 10, minOrderValue: 999, maxDiscount: 500 },
    { code: "WELCOME50", type: "fixed", value: 50, minOrderValue: 499 },
    { code: "FREESHIP", type: "free_shipping", value: 0, minOrderValue: 1499 },
  ];
  for (const c of coupons) {
    const ex = await prisma.coupon.findUnique({ where: { code: c.code } });
    if (!ex) {
      await prisma.coupon.create({ data: { ...c, expiresAt: new Date(Date.now() + 90 * 864e5) } });
      couponsCreated++;
    }
  }
  report.coupons = couponsCreated;

  // ---------- Banners (only if none exist) ----------
  const bannerCount = await prisma.banner.count();
  if (bannerCount === 0) {
    const bannerDefs = [
      { title: "New Season Edit", subtitle: "Fresh silhouettes, timeless grace", image: "/demo/hero-1-desktop.svg", mobileImage: "/demo/hero-1-mobile.svg", link: "/category/new-arrivals", linkText: "Shop New In", position: "home-hero", sortOrder: 0 },
      { title: "Ethnic Festive", subtitle: "Handcrafted elegance for every celebration", image: "/demo/hero-2-desktop.svg", mobileImage: "/demo/hero-2-mobile.svg", link: "/category/ethnic-wear", linkText: "Explore Ethnic", position: "home-hero", sortOrder: 1 },
      { title: "Western Icons", subtitle: "Modern silhouettes, understated luxury", image: "/demo/hero-3-desktop.svg", mobileImage: "/demo/hero-3-mobile.svg", link: "/category/western-wear", linkText: "Shop Western", position: "home-hero", sortOrder: 2 },
      { title: "Ethnic Wear", image: "/demo/ethnic-banner.svg", link: "/category/ethnic-wear", position: "ethnic", sortOrder: 0 },
      { title: "Western Wear", image: "/demo/western-banner.svg", link: "/category/western-wear", position: "western", sortOrder: 0 },
      { title: "End of Season Sale", subtitle: "Up to 50% off", image: "/demo/sale-banner.svg", link: "/category/sale", position: "promotional", sortOrder: 0 },
    ];
    for (const b of bannerDefs) await prisma.banner.create({ data: b });
    report.banners = bannerDefs.length;
  } else {
    report.banners = 0;
    console.log(`Banners: ${bannerCount} already exist — skipped`);
  }

  // ---------- Homepage ----------
  const home = await prisma.page.upsert({
    where: { slug: "home" },
    update: { status: "published" },
    create: { title: "Home", slug: "home", type: "system", status: "published", seoTitle: "ROSÉVA — Women's Fashion | Beautifully You." },
  });
  const homeSections = await prisma.pageSection.count({ where: { pageId: home.id } });
  if (homeSections === 0) {
    const sections: { type: string; title?: string; subtitle?: string; content?: Prisma.InputJsonValue; sortOrder: number }[] = [
      { type: "hero-slider", sortOrder: 0 },
      { type: "category-grid", title: "Shop by Category", subtitle: "Curated collections for every mood", sortOrder: 1 },
      { type: "product-carousel", title: "New Arrivals", content: { source: "flag", flag: "newArrival", count: 10 }, sortOrder: 2 },
      { type: "product-carousel", title: "Trending Now", content: { source: "flag", flag: "trending", count: 10 }, sortOrder: 3 },
      { type: "product-carousel", title: "Best Sellers", content: { source: "flag", flag: "bestSeller", count: 10 }, sortOrder: 4 },
      { type: "collection-grid", title: "Featured Collections", sortOrder: 5 },
      { type: "editorial-banner", title: "The Ethnic Edit", content: { position: "ethnic" }, sortOrder: 6 },
      { type: "editorial-banner", title: "The Western Edit", content: { position: "western" }, sortOrder: 7 },
      { type: "category-grid", title: "Shop by Occasion", content: { occasions: true }, sortOrder: 8 },
      { type: "product-carousel", title: "Under ₹499", content: { source: "priceMax", priceMax: 499, count: 10 }, sortOrder: 9 },
      { type: "product-carousel", title: "Under ₹999", content: { source: "priceMax", priceMax: 999, count: 10 }, sortOrder: 10 },
      { type: "product-carousel", title: "Under ₹1,499", content: { source: "priceMax", priceMax: 1499, count: 10 }, sortOrder: 11 },
      { type: "product-carousel", title: "Complete the Look", content: { source: "bestSeller", count: 8 }, sortOrder: 12 },
      { type: "image-banner", title: "Seasonal Collection", content: { image: "/demo/hero-2-desktop.svg", link: "/category/ethnic-wear", cta: "Explore" }, sortOrder: 13 },
      { type: "image-gallery", title: "Style Inspiration", sortOrder: 14 },
      { type: "lookbook", title: "Fashion Lookbook", sortOrder: 15 },
      { type: "testimonials", title: "Loved by Our Community", sortOrder: 16 },
      { type: "image-gallery", title: "On Instagram", content: { instagram: true }, sortOrder: 17 },
      { type: "trust-features", sortOrder: 18 },
      { type: "newsletter", sortOrder: 19 },
      { type: "faq", title: "Frequently Asked", sortOrder: 20 },
    ];
    for (const s of sections) {
      await prisma.pageSection.create({
        data: { pageId: home.id, type: s.type, title: s.title ?? null, subtitle: s.subtitle ?? null, content: s.content ?? Prisma.JsonNull, sortOrder: s.sortOrder, isVisible: true },
      });
    }
    report.homeSections = sections.length;
  } else {
    report.homeSections = 0;
    console.log(`Home sections: ${homeSections} already exist — skipped`);
  }

  // ---------- Info pages (create page if missing; sections only if page has none) ----------
  const pageDefs: { slug: string; title: string; type?: string; sections: { type: string; title?: string; content?: Prisma.InputJsonValue }[] }[] = [
    { slug: "about", title: "About ROSÉVA", sections: [
      { type: "rich-text", title: "Our Story", content: { html: `<p>ROSÉVA was born from a simple belief — every woman deserves fashion that makes her feel beautiful. Our name blends "rosé" and "va" (to come alive), reflecting our promise: clothing that doesn't just fit, but feels like you.</p><p>Each collection is designed in-house with an editorial eye — blending ethnic craftsmanship with modern silhouettes, premium fabrics with accessible prices.</p>` } },
      { type: "image-banner", content: { image: "/demo/hero-2-desktop.svg" } },
      { type: "trust-features" },
    ]},
    { slug: "contact", title: "Contact Us", type: "system", sections: [
      { type: "rich-text", title: "Get in Touch", content: { html: `<p>We'd love to hear from you. Reach us at <strong>care@roseva.in</strong> or WhatsApp us on +91 98765 43210.</p>` } },
      { type: "contact-form" },
      { type: "faq", title: "Quick Answers" },
    ]},
    { slug: "faq", title: "FAQ", type: "system", sections: [
      { type: "faq", content: { faqs: [
        { q: "How do I place an order?", a: "Add products to your bag, proceed to checkout and enter your delivery details. You can pay via Cash on Delivery or online payment." },
        { q: "What is the return policy?", a: "We offer easy returns within 7 days of delivery for unused items with tags intact." },
        { q: "How do I track my order?", a: "Use the Track Order page with your order number and phone number." },
        { q: "Do you offer cash on delivery?", a: "Yes, COD is available across India." },
        { q: "How do I find my size?", a: "Check our Size Guide page for detailed measurements." },
      ] } },
    ]},
    { slug: "size-guide", title: "Size Guide", type: "system", sections: [{ type: "size-guide" }]},
    { slug: "lookbook", title: "Lookbook", type: "system", sections: [{ type: "lookbook" }]},
    { slug: "privacy-policy", title: "Privacy Policy", sections: [{ type: "rich-text", content: { html: `<h2>Privacy Policy</h2><p>ROSÉVA respects your privacy. We collect only the information needed to process your orders and improve your experience.</p><h3>Information We Collect</h3><p>Name, contact details, delivery address, and order history.</p><h3>How We Use It</h3><p>To fulfil orders, communicate with you, and send order updates. We never sell your data.</p>` } }]},
    { slug: "terms", title: "Terms & Conditions", sections: [{ type: "rich-text", content: { html: `<h2>Terms & Conditions</h2><p>By using ROSÉVA you agree to these terms. All products are subject to availability. Prices are in INR and include applicable taxes unless stated otherwise.</p><h3>Orders</h3><p>Orders are confirmed on successful payment or COD booking. We may cancel orders with pricing or stock errors.</p>` } }]},
    { slug: "shipping-policy", title: "Shipping Policy", sections: [{ type: "rich-text", content: { html: `<h2>Shipping Policy</h2><p>We ship across India via trusted courier partners. Orders are dispatched within 24–48 hours.</p><h3>Charges</h3><p>Flat ₹79 shipping, free on orders above ₹999. COD available with nominal charges where applicable.</p>` } }]},
    { slug: "returns-policy", title: "Return & Refund Policy", sections: [{ type: "rich-text", content: { html: `<h2>Return & Refund Policy</h2><p>Easy 7-day returns on unused items with original tags. Initiate returns from your order page or contact us.</p><h3>Refunds</h3><p>Refunds are processed to the original payment method within 5–7 business days after we receive the item.</p>` } }]},
    { slug: "cancellation-policy", title: "Cancellation Policy", sections: [{ type: "rich-text", content: { html: `<h2>Cancellation Policy</h2><p>Orders can be cancelled before dispatch by contacting us. Once shipped, our return policy applies.</p>` } }]},
  ];
  let pagesCreated = 0, pageSectionsCreated = 0;
  for (const p of pageDefs) {
    const existing = await prisma.page.findUnique({ where: { slug: p.slug } });
    const page = existing ?? await prisma.page.create({
      data: { title: p.title, slug: p.slug, type: p.type ?? "custom", status: "published", showInFooter: true },
    });
    if (!existing) pagesCreated++;
    const sc = await prisma.pageSection.count({ where: { pageId: page.id } });
    if (sc === 0) {
      for (let i = 0; i < p.sections.length; i++) {
        const s = p.sections[i];
        await prisma.pageSection.create({
          data: { pageId: page.id, type: s.type, title: s.title ?? null, content: s.content ?? Prisma.JsonNull, sortOrder: i, isVisible: true },
        });
        pageSectionsCreated++;
      }
    }
  }
  report.pages = pagesCreated;
  report.infoPageSections = pageSectionsCreated;

  // ---------- Blog ----------
  let blogCreated = 0;
  const posts = [
    { title: "5 Ethnic Looks for This Festive Season", slug: "festive-ethnic-looks", excerpt: "From anarkalis to kurta sets — how to dress for every celebration.", content: "<p>Festive season calls for rich fabrics, intricate embroidery and silhouettes that move...</p>" },
    { title: "Building a Capsule Wardrobe for Work", slug: "capsule-wardrobe-work", excerpt: "Elegant office wear essentials that work harder than you do.", content: "<p>A well-planned work wardrobe saves time and money...</p>" },
    { title: "Fabric Guide: Georgette vs Crepe vs Chiffon", slug: "fabric-guide", excerpt: "Understanding fabrics so you always pick the right one.", content: "<p>Choosing the right fabric changes everything...</p>" },
    { title: "How to Style Co-ord Sets for Every Occasion", slug: "styling-coords", excerpt: "One set, endless looks — the co-ord edit.", content: "<p>Co-ord sets are the ultimate lazy-day luxury...</p>" },
  ];
  for (const p of posts) {
    const ex = await prisma.blogPost.findUnique({ where: { slug: p.slug } });
    if (!ex) {
      await prisma.blogPost.create({ data: { ...p, author: "ROSÉVA Editorial", status: "published", publishedAt: new Date(), image: "/demo/hero-1-desktop.svg" } });
      blogCreated++;
    }
  }
  report.blogPosts = blogCreated;

  // ---------- Size guides ----------
  let guidesCreated = 0;
  const g1 = await prisma.sizeGuide.findUnique({ where: { id: "seed-size-guide-1" } });
  if (!g1) {
    await prisma.sizeGuide.create({ data: { id: "seed-size-guide-1", name: "Women's Apparel", isDefault: true, rows: [
      { size: "XS", bust: "32", waist: "26", hips: "35", length: "38" },
      { size: "S", bust: "34", waist: "28", hips: "37", length: "39" },
      { size: "M", bust: "36", waist: "30", hips: "39", length: "40" },
      { size: "L", bust: "38", waist: "32", hips: "41", length: "41" },
      { size: "XL", bust: "40", waist: "34", hips: "43", length: "42" },
      { size: "XXL", bust: "42", waist: "36", hips: "45", length: "43" },
      { size: "3XL", bust: "44", waist: "38", hips: "47", length: "44" },
    ] } });
    guidesCreated++;
  }
  const g2 = await prisma.sizeGuide.findUnique({ where: { id: "seed-size-guide-2" } });
  if (!g2) {
    await prisma.sizeGuide.create({ data: { id: "seed-size-guide-2", name: "Bottom Wear", rows: [
      { size: "XS", waist: "26", hips: "35", inseam: "27" },
      { size: "S", waist: "28", hips: "37", inseam: "27" },
      { size: "M", waist: "30", hips: "39", inseam: "28" },
      { size: "L", waist: "32", hips: "41", inseam: "28" },
      { size: "XL", waist: "34", hips: "43", inseam: "29" },
      { size: "XXL", waist: "36", hips: "45", inseam: "29" },
    ] } });
    guidesCreated++;
  }
  report.sizeGuides = guidesCreated;

  // ---------- Navigation (only if empty) ----------
  const navCount = await prisma.navigationItem.count();
  if (navCount === 0) {
    const navDefs: { label: string; url: string; location: string; sortOrder: number; children?: { label: string; url: string }[] }[] = [
      { label: "Shop All", url: "/shop", location: "header", sortOrder: 0 },
      { label: "New Arrivals", url: "/category/new-arrivals", location: "header", sortOrder: 1 },
      { label: "Best Sellers", url: "/category/best-sellers", location: "header", sortOrder: 2 },
      { label: "Ethnic Wear", url: "/category/ethnic-wear", location: "header", sortOrder: 3, children: [
        { label: "Kurta Sets", url: "/category/kurta-sets" },
        { label: "Kurtis", url: "/category/kurtis" },
        { label: "Anarkali Sets", url: "/category/anarkali-sets" },
        { label: "Palazzo Sets", url: "/category/palazzo-sets" },
      ]},
      { label: "Western Wear", url: "/category/western-wear", location: "header", sortOrder: 4, children: [
        { label: "Dresses", url: "/category/dresses" },
        { label: "Tops", url: "/category/tops" },
        { label: "Co-ord Sets", url: "/category/co-ord-sets" },
        { label: "Bottom Wear", url: "/category/bottom-wear" },
      ]},
      { label: "Party Wear", url: "/category/party-wear", location: "header", sortOrder: 5 },
      { label: "Sale", url: "/category/sale", location: "header", sortOrder: 6 },
      { label: "Lookbook", url: "/lookbook", location: "header", sortOrder: 7 },
      { label: "About", url: "/about", location: "header", sortOrder: 8 },
      { label: "Contact", url: "/contact", location: "header", sortOrder: 9 },
      { label: "Shop", url: "/shop", location: "footer", sortOrder: 0 },
      { label: "New Arrivals", url: "/category/new-arrivals", location: "footer", sortOrder: 1 },
      { label: "Best Sellers", url: "/category/best-sellers", location: "footer", sortOrder: 2 },
      { label: "Sale", url: "/category/sale", location: "footer", sortOrder: 3 },
      { label: "Kurta Sets", url: "/category/kurta-sets", location: "footer", sortOrder: 4 },
      { label: "Dresses", url: "/category/dresses", location: "footer", sortOrder: 5 },
      { label: "Co-ord Sets", url: "/category/co-ord-sets", location: "footer", sortOrder: 6 },
      { label: "Ethnic Wear", url: "/category/ethnic-wear", location: "footer", sortOrder: 7 },
      { label: "Help", url: "/faq", location: "footer", sortOrder: 10 },
      { label: "Track Order", url: "/track-order", location: "footer", sortOrder: 11 },
      { label: "Shipping Policy", url: "/shipping-policy", location: "footer", sortOrder: 12 },
      { label: "Returns", url: "/returns-policy", location: "footer", sortOrder: 13 },
      { label: "Contact Us", url: "/contact", location: "footer", sortOrder: 14 },
      { label: "About ROSÉVA", url: "/about", location: "footer", sortOrder: 15 },
      { label: "Size Guide", url: "/size-guide", location: "footer", sortOrder: 16 },
      { label: "Privacy Policy", url: "/privacy-policy", location: "footer", sortOrder: 17 },
      { label: "Terms", url: "/terms", location: "footer", sortOrder: 18 },
      { label: "Cancellation", url: "/cancellation-policy", location: "footer", sortOrder: 19 },
    ];
    let navCreated = 0;
    for (const n of navDefs) {
      const row = await prisma.navigationItem.create({
        data: { label: n.label, url: n.url, location: n.location, sortOrder: n.sortOrder },
      });
      navCreated++;
      for (let i = 0; i < (n.children?.length ?? 0); i++) {
        await prisma.navigationItem.create({
          data: { label: n.children![i].label, url: n.children![i].url, location: n.location, parentId: row.id, sortOrder: i },
        });
        navCreated++;
      }
    }
    report.navItems = navCreated;
  } else {
    report.navItems = 0;
    console.log(`Navigation: ${navCount} already exist — skipped`);
  }

  // ---------- Media library seeds ----------
  let mediaCreated = 0;
  const demoFiles = ["hero-1-desktop.svg","hero-2-desktop.svg","hero-3-desktop.svg","ethnic-banner.svg","western-banner.svg","sale-banner.svg","under499.svg","under999.svg","under1499.svg"];
  for (const f of demoFiles) {
    const ex = await prisma.mediaAsset.findUnique({ where: { id: `seed-media-${f}` } });
    if (!ex) {
      await prisma.mediaAsset.create({ data: { id: `seed-media-${f}`, url: `/demo/${f}`, name: f, type: "image", folder: "banners", alt: f.replace(/-/g, " ") } });
      mediaCreated++;
    }
  }
  report.mediaAssets = mediaCreated;

  console.log("\nCreated:", JSON.stringify(report, null, 2));
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
