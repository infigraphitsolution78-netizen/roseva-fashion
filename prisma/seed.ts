import { PrismaClient, Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { defaultSettings } from "../src/lib/defaults";
import { slugify } from "../src/lib/utils";

const prisma = new PrismaClient();
const img = (n: number) => `/demo/product-${String(n).padStart(2, "0")}.svg`;

// ---------- helpers ----------
function pickImages(seed: number, count = 4) {
  const out: string[] = [];
  for (let i = 0; i < count; i++) out.push(img(((seed * 7 + i * 11) % 56) + 1));
  return [...new Set(out)];
}

async function main() {
  if (process.env.NODE_ENV === "production" && process.env.SEED_ALLOW_PRODUCTION !== "1") {
    throw new Error("Refusing to seed a production database. Set SEED_ALLOW_PRODUCTION=1 to override.");
  }
  console.log("Seeding ROSÉVA…");

  // ---------- Settings ----------
  for (const s of defaultSettings()) {
    await prisma.setting.upsert({
      where: { key: s.key },
      update: { value: s.value as Prisma.InputJsonValue, group: s.group },
      create: { key: s.key, value: s.value as Prisma.InputJsonValue, group: s.group },
    });
  }

  // ---------- Roles & admin ----------
  const superAdmin = await prisma.role.upsert({
    where: { name: "super-admin" },
    update: {},
    create: { name: "super-admin", label: "Super Admin", permissions: ["*"], isSystem: true },
  });
  const adminRole = await prisma.role.upsert({
    where: { name: "admin" },
    update: {},
    create: {
      name: "admin",
      label: "Admin",
      isSystem: true,
      permissions: [
        "dashboard", "products", "categories", "collections", "inventory", "orders",
        "customers", "coupons", "offers", "homepage", "pages", "navigation", "banners",
        "media", "reviews", "blog", "lookbook", "sizeguides", "shipping", "payments",
        "theme", "seo", "settings", "enquiries", "subscribers", "admins", "logs",
      ],
    },
  });
  const staffRole = await prisma.role.upsert({
    where: { name: "staff" },
    update: {},
    create: {
      name: "staff",
      label: "Staff",
      isSystem: true,
      permissions: ["dashboard", "orders", "products", "customers"],
    },
  });
  void adminRole;
  void staffRole;

  const adminEmail = process.env.SEED_ADMIN_EMAIL || "admin@roseva.in";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "Roseva@123";
  await prisma.adminUser.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      name: "ROSÉVA Admin",
      email: adminEmail,
      passwordHash: await bcrypt.hash(adminPassword, 10),
      roleId: superAdmin.id,
    },
  });
  console.log(`Admin: ${adminEmail} / ${adminPassword}`);

  // ---------- Categories ----------
  const catDefs: { name: string; slug: string; parent?: string; image?: string; featured?: boolean }[] = [
    { name: "Kurta Sets", slug: "kurta-sets", image: "/demo/cat-kurta-sets.svg", featured: true },
    { name: "Kurtis", slug: "kurtis", image: "/demo/cat-kurtis.svg" },
    { name: "Tops", slug: "tops", image: "/demo/cat-tops.svg" },
    { name: "Crop Tops", slug: "crop-tops", image: "/demo/cat-crop-tops.svg" },
    { name: "Jeans", slug: "jeans", image: "/demo/cat-jeans.svg" },
    { name: "Dresses", slug: "dresses", image: "/demo/cat-dresses.svg", featured: true },
    { name: "Co-ord Sets", slug: "co-ord-sets", image: "/demo/cat-co-ord-sets.svg" },
    { name: "Ethnic Wear", slug: "ethnic-wear", image: "/demo/cat-ethnic-wear.svg", featured: true },
    { name: "Western Wear", slug: "western-wear", image: "/demo/cat-western-wear.svg", featured: true },
    { name: "Party Wear", slug: "party-wear", image: "/demo/cat-party-wear.svg" },
    { name: "Casual Wear", slug: "casual-wear", image: "/demo/cat-casual-wear.svg" },
    { name: "Office Wear", slug: "office-wear", image: "/demo/cat-office-wear.svg" },
    { name: "Bottom Wear", slug: "bottom-wear", image: "/demo/cat-bottom-wear.svg" },
    { name: "Anarkali Sets", slug: "anarkali-sets", image: "/demo/cat-anarkali-sets.svg", featured: true },
    { name: "Palazzo Sets", slug: "palazzo-sets", image: "/demo/cat-palazzo-sets.svg" },
    { name: "Shirts", slug: "shirts", image: "/demo/cat-shirts.svg" },
    { name: "Trousers", slug: "trousers", image: "/demo/cat-trousers.svg" },
    { name: "Skirts", slug: "skirts", image: "/demo/cat-skirts.svg" },
    { name: "New Arrivals", slug: "new-arrivals", image: "/demo/cat-new-arrivals.svg" },
    { name: "Best Sellers", slug: "best-sellers", image: "/demo/cat-best-sellers.svg" },
    { name: "Sale", slug: "sale", image: "/demo/cat-sale.svg" },
  ];
  const subDefs: { name: string; slug: string; parent: string }[] = [
    { name: "Straight Kurtis", slug: "straight-kurtis", parent: "kurtis" },
    { name: "A-Line Kurtis", slug: "a-line-kurtis", parent: "kurtis" },
    { name: "Maxi Dresses", slug: "maxi-dresses", parent: "dresses" },
    { name: "Midi Dresses", slug: "midi-dresses", parent: "dresses" },
    { name: "Gowns", slug: "gowns", parent: "dresses" },
    { name: "Festive Ethnic", slug: "festive-ethnic", parent: "ethnic-wear" },
    { name: "Everyday Ethnic", slug: "everyday-ethnic", parent: "ethnic-wear" },
    { name: "Formal Shirts", slug: "formal-shirts", parent: "shirts" },
    { name: "Casual Bottoms", slug: "casual-bottoms", parent: "bottom-wear" },
  ];

  const catIds = new Map<string, string>();
  for (let i = 0; i < catDefs.length; i++) {
    const c = catDefs[i];
    const row = await prisma.category.upsert({
      where: { slug: c.slug },
      update: { name: c.name, image: c.image, sortOrder: i, isFeatured: !!c.featured },
      create: {
        name: c.name, slug: c.slug, image: c.image, sortOrder: i,
        isFeatured: !!c.featured,
        seoTitle: `${c.name} — ROSÉVA`,
        seoDescription: `Shop ${c.name.toLowerCase()} online at ROSÉVA. Elegant, affordable fashion delivered across India.`,
      },
    });
    catIds.set(c.slug, row.id);
  }
  for (const s of subDefs) {
    const parentId = catIds.get(s.parent);
    if (!parentId) continue;
    const row = await prisma.category.upsert({
      where: { slug: s.slug },
      update: { name: s.name, parentId },
      create: { name: s.name, slug: s.slug, parentId, sortOrder: 0 },
    });
    catIds.set(s.slug, row.id);
  }

  // ---------- Collections ----------
  const collectionDefs = [
    { name: "New In", slug: "new-in", type: "rule", rule: { flag: "newArrival" } },
    { name: "Best Sellers", slug: "best-sellers-collection", type: "manual" },
    { name: "Under ₹499", slug: "under-499", type: "rule", rule: { priceMax: 499 } },
    { name: "Party Edit", slug: "party-edit", type: "manual" },
    { name: "Office Edit", slug: "office-edit", type: "manual" },
    { name: "Festive Ethnic", slug: "festive-ethnic", type: "manual" },
    { name: "Sale", slug: "sale-collection", type: "manual" },
  ];
  const collIds = new Map<string, string>();
  for (let i = 0; i < collectionDefs.length; i++) {
    const c = collectionDefs[i];
    const row = await prisma.collection.upsert({
      where: { slug: c.slug },
      update: { name: c.name, type: c.type, rule: c.rule as Prisma.InputJsonValue, sortOrder: i },
      create: {
        name: c.name, slug: c.slug, type: c.type,
        rule: c.rule as Prisma.InputJsonValue, sortOrder: i,
        image: `/demo/cat-${c.slug === "under-499" ? "tops" : c.slug.replace("-collection", "")}.svg`,
      },
    });
    collIds.set(c.slug, row.id);
  }

  // ---------- Products ----------
  const SIZES_DRESS = ["XS", "S", "M", "L", "XL", "XXL"];
  const SIZES_BOTTOM = ["XS", "S", "M", "L", "XL", "XXL", "3XL"];
  const COLORS = [
    { name: "Maroon", hex: "#78364D" },
    { name: "Rose", hex: "#E8B4C3" },
    { name: "Ivory", hex: "#FFF3E4" },
    { name: "Champagne", hex: "#D6B98C" },
    { name: "Blush", hex: "#F4DCE3" },
    { name: "Espresso", hex: "#3E2430" },
  ];

  interface PDef {
    name: string; cat: string; price: number; mrp?: number;
    colors?: number[]; sizes?: string[]; seed: number;
    fabric?: string; pattern?: string; occasion?: string; fit?: string;
    neck?: string; sleeve?: string; desc?: string;
    featured?: boolean; trending?: boolean; best?: boolean; isNew?: boolean; onSale?: boolean;
    collections?: string[]; sub?: string;
  }

  const FABRICS = ["Cotton", "Georgette", "Crepe", "Chiffon", "Linen", "Silk Blend", "Rayon", "Velvet"];
  const PATTERNS = ["Solid", "Floral", "Embroidered", "Printed", "Zari Work", "Thread Work", "Geometric", "Paisley"];
  const OCCASIONS = ["Casual", "Party", "Office", "Festive", "Wedding", "Brunch", "Vacation", "Date Night"];
  const FITS = ["Regular", "Slim", "Relaxed", "Oversized", "A-Line", "Bodycon"];

  const productDefs: PDef[] = [];
  // Ethnic
  const ethnicNames = [
    "Aurelia Embroidered Kurta Set", "Meera Festive Anarkali", "Zoya Chikankari Kurti",
    "Ira Banarasi Kurta Set", "Tara Jaipuri Kurta", "Nisha Georgette Kurti Set",
    "Rhea Anarkali Gown", "Sana Cotton Kurta Set", "Diya Festive Lehenga Set",
    "Anaya Silk Kurta Set", "Priya Casual Kurti", "Kavya Embroidered Kurta",
    "Mira Palazzo Kurta Set", "Ritu Printed Kurta", "Sara A-Line Kurti",
    "Fiza Festive Kurta Set", "Gauri Cotton Kurta", "Hina Chikankari Set",
  ];
  ethnicNames.forEach((name, i) => {
    productDefs.push({
      name, cat: i % 3 === 0 ? "anarkali-sets" : i % 3 === 1 ? "kurta-sets" : "kurtis",
      price: [899, 1299, 1499, 1799, 999, 1199, 2199, 799][i % 8],
      mrp: [1499, 1999, 2499, 2999, 1599, 1899, 3299, 1299][i % 8],
      seed: i + 1, sizes: SIZES_DRESS, colors: [i % 2, (i + 2) % 6],
      fabric: FABRICS[i % FABRICS.length], pattern: PATTERNS[i % PATTERNS.length],
      occasion: i % 2 ? "Festive" : "Casual", fit: "A-Line",
      neck: "Round Neck", sleeve: "3/4 Sleeve",
      featured: i < 4, trending: i < 5, best: i < 3, isNew: i >= 12,
      onSale: i >= 14, collections: i < 3 ? ["festive-ethnic"] : [],
      sub: i % 3 === 2 ? "straight-kurtis" : undefined,
      desc: "A beautifully crafted piece from the ROSÉVA ethnic edit — premium fabrics, intricate detailing and a silhouette that flatters every frame.",
    });
  });

  // Western / dresses / tops / bottoms
  const westernDefs: PDef[] = [
    { name: "Elena Floral Midi Dress", cat: "dresses", price: 1499, mrp: 2499, seed: 20, sizes: SIZES_DRESS, colors: [1, 3], fabric: "Crepe", pattern: "Floral", occasion: "Brunch", fit: "A-Line", neck: "V Neck", sleeve: "Cap Sleeve", featured: true, best: true, collections: ["party-edit"] },
    { name: "Bella Slip Midi Dress", cat: "dresses", price: 1199, mrp: 1999, seed: 21, sizes: SIZES_DRESS, colors: [2, 4], fabric: "Satin", pattern: "Solid", occasion: "Date Night", fit: "Slim", neck: "Square Neck", sleeve: "Sleeveless", trending: true },
    { name: "Cora Bodycon Dress", cat: "dresses", price: 1799, mrp: 2799, seed: 22, sizes: SIZES_DRESS, colors: [0, 1], fabric: "Velvet", pattern: "Solid", occasion: "Party", fit: "Bodycon", neck: "Halter", sleeve: "Sleeveless", featured: true, collections: ["party-edit"] },
    { name: "Nora Tiered Maxi Dress", cat: "dresses", price: 1999, mrp: 3299, seed: 23, sizes: SIZES_DRESS, colors: [2, 5], fabric: "Georgette", pattern: "Printed", occasion: "Vacation", fit: "A-Line", neck: "Round Neck", sleeve: "Flutter Sleeve", isNew: true, sub: "maxi-dresses" },
    { name: "Ivy Wrap Dress", cat: "dresses", price: 1399, mrp: 2199, seed: 24, sizes: SIZES_DRESS, colors: [3, 4], fabric: "Rayon", pattern: "Solid", occasion: "Office", fit: "Regular", neck: "V Neck", sleeve: "3/4 Sleeve" },
    { name: "Luna Satin Gown", cat: "dresses", price: 2999, mrp: 4499, seed: 25, sizes: SIZES_DRESS, colors: [0, 5], fabric: "Satin", pattern: "Zari Work", occasion: "Wedding", fit: "Slim", neck: "Sweetheart", sleeve: "Sleeveless", featured: true, collections: ["party-edit", "festive-ethnic"], sub: "gowns" },
    { name: "Maya Cotton Top", cat: "tops", price: 599, mrp: 999, seed: 26, sizes: SIZES_BOTTOM, colors: [1, 2], fabric: "Cotton", pattern: "Printed", occasion: "Casual", fit: "Regular", neck: "Crew Neck", sleeve: "Short Sleeve", isNew: true },
    { name: "Tara Ribbed Knit Top", cat: "tops", price: 799, mrp: 1299, seed: 27, sizes: SIZES_BOTTOM, colors: [4, 5], fabric: "Cotton", pattern: "Solid", occasion: "Casual", fit: "Slim", neck: "V Neck", sleeve: "Long Sleeve" },
    { name: "Vera Satin Camisole", cat: "tops", price: 899, mrp: 1499, seed: 28, sizes: SIZES_BOTTOM, colors: [1, 3], fabric: "Satin", pattern: "Solid", occasion: "Party", fit: "Slim", neck: "Spaghetti", sleeve: "Sleeveless", trending: true },
    { name: "Zara Linen Shirt", cat: "shirts", price: 1299, mrp: 1999, seed: 29, sizes: SIZES_BOTTOM, colors: [2, 3], fabric: "Linen", pattern: "Solid", occasion: "Office", fit: "Regular", neck: "Collar", sleeve: "Long Sleeve", collections: ["office-edit"], sub: "formal-shirts" },
    { name: "Alba Oversized Shirt", cat: "shirts", price: 1099, mrp: 1799, seed: 30, sizes: SIZES_BOTTOM, colors: [1, 4], fabric: "Cotton", pattern: "Printed", occasion: "Casual", fit: "Oversized", neck: "Collar", sleeve: "Long Sleeve" },
    { name: "Bryn Pleated Trousers", cat: "trousers", price: 999, mrp: 1599, seed: 31, sizes: SIZES_BOTTOM, colors: [2, 5], fabric: "Polyester", pattern: "Solid", occasion: "Office", fit: "Regular", neck: "", sleeve: "", collections: ["office-edit"] },
    { name: "Cleo Wide Leg Jeans", cat: "jeans", price: 1499, mrp: 2499, seed: 32, sizes: SIZES_BOTTOM, colors: [5, 3], fabric: "Denim", pattern: "Solid", occasion: "Casual", fit: "Relaxed", neck: "", sleeve: "", trending: true, onSale: true },
    { name: "Demi Slim Jeans", cat: "jeans", price: 1299, mrp: 1999, seed: 33, sizes: SIZES_BOTTOM, colors: [5], fabric: "Denim", pattern: "Solid", occasion: "Casual", fit: "Slim", neck: "", sleeve: "" },
    { name: "Esme Flared Jeans", cat: "jeans", price: 1599, mrp: 2599, seed: 34, sizes: SIZES_BOTTOM, colors: [5, 0], fabric: "Denim", pattern: "Embroidered", occasion: "Casual", fit: "A-Line", neck: "", sleeve: "", isNew: true },
    { name: "Faye Pleated Midi Skirt", cat: "skirts", price: 899, mrp: 1499, seed: 35, sizes: SIZES_DRESS, colors: [4, 1], fabric: "Georgette", pattern: "Pleated", occasion: "Party", fit: "A-Line", neck: "", sleeve: "", collections: ["party-edit"] },
    { name: "Gia Satin Slip Skirt", cat: "skirts", price: 799, mrp: 1299, seed: 36, sizes: SIZES_DRESS, colors: [0, 2], fabric: "Satin", pattern: "Solid", occasion: "Date Night", fit: "Slim", neck: "", sleeve: "" },
    { name: "Hana Crop Top", cat: "crop-tops", price: 499, mrp: 899, seed: 37, sizes: SIZES_BOTTOM, colors: [1, 4], fabric: "Cotton", pattern: "Printed", occasion: "Casual", fit: "Slim", neck: "Crew Neck", sleeve: "Short Sleeve", isNew: true },
    { name: "Iris Ribbed Crop Top", cat: "crop-tops", price: 599, mrp: 999, seed: 38, sizes: SIZES_BOTTOM, colors: [5, 3], fabric: "Cotton", pattern: "Solid", occasion: "Casual", fit: "Slim", neck: "V Neck", sleeve: "Long Sleeve" },
    { name: "Jade Co-ord Set", cat: "co-ord-sets", price: 1899, mrp: 2999, seed: 39, sizes: SIZES_DRESS, colors: [2, 3], fabric: "Rayon", pattern: "Printed", occasion: "Vacation", fit: "Regular", neck: "Round Neck", sleeve: "Short Sleeve", featured: true, collections: ["party-edit"] },
    { name: "Kira Co-ord Set", cat: "co-ord-sets", price: 2199, mrp: 3499, seed: 40, sizes: SIZES_DRESS, colors: [0, 4], fabric: "Georgette", pattern: "Floral", occasion: "Party", fit: "Regular", neck: "V Neck", sleeve: "Flutter Sleeve", trending: true },
    { name: "Lena Office Co-ord", cat: "co-ord-sets", price: 2499, mrp: 3999, seed: 41, sizes: SIZES_DRESS, colors: [2, 5], fabric: "Crepe", pattern: "Solid", occasion: "Office", fit: "Regular", neck: "Collar", sleeve: "Long Sleeve", collections: ["office-edit"] },
    { name: "Mona Palazzo Set", cat: "palazzo-sets", price: 1599, mrp: 2599, seed: 42, sizes: SIZES_DRESS, colors: [3, 4], fabric: "Rayon", pattern: "Printed", occasion: "Festive", fit: "Relaxed", neck: "Round Neck", sleeve: "3/4 Sleeve", collections: ["festive-ethnic"] },
    { name: "Nyla Anarkali Set", cat: "anarkali-sets", price: 2799, mrp: 4499, seed: 43, sizes: SIZES_DRESS, colors: [0, 1], fabric: "Georgette", pattern: "Zari Work", occasion: "Wedding", fit: "A-Line", neck: "Round Neck", sleeve: "Full Sleeve", featured: true, best: true, collections: ["festive-ethnic"] },
    { name: "Opal Party Gown", cat: "party-wear", price: 3299, mrp: 5499, seed: 44, sizes: SIZES_DRESS, colors: [0, 5], fabric: "Satin", pattern: "Embroidered", occasion: "Party", fit: "Slim", neck: "Halter", sleeve: "Sleeveless", featured: true, onSale: true },
    { name: "Pia Casual Kurti", cat: "kurtis", price: 699, mrp: 1199, seed: 45, sizes: SIZES_DRESS, colors: [4, 1], fabric: "Cotton", pattern: "Printed", occasion: "Casual", fit: "Regular", neck: "Round Neck", sleeve: "Short Sleeve" },
    { name: "Quinn Denim Jacket Top", cat: "tops", price: 999, mrp: 1699, seed: 46, sizes: SIZES_BOTTOM, colors: [5], fabric: "Denim", pattern: "Solid", occasion: "Casual", fit: "Regular", neck: "Collar", sleeve: "Long Sleeve" },
    { name: "Rhea Silk Blend Kurti", cat: "kurtis", price: 1399, mrp: 2199, seed: 47, sizes: SIZES_DRESS, colors: [0, 2], fabric: "Silk Blend", pattern: "Thread Work", occasion: "Festive", fit: "A-Line", neck: "Mandarin", sleeve: "3/4 Sleeve", trending: true, collections: ["festive-ethnic"] },
    { name: "Sia Handloom Kurta Set", cat: "kurta-sets", price: 1899, mrp: 2999, seed: 48, sizes: SIZES_DRESS, colors: [2, 3], fabric: "Cotton", pattern: "Handloom", occasion: "Festive", fit: "A-Line", neck: "Band Collar", sleeve: "Full Sleeve", isNew: true, collections: ["festive-ethnic"] },
    { name: "Tia Straight Kurti", cat: "kurtis", price: 599, mrp: 999, seed: 49, sizes: SIZES_DRESS, colors: [1, 4], fabric: "Rayon", pattern: "Solid", occasion: "Casual", fit: "Regular", neck: "Round Neck", sleeve: "Short Sleeve", sub: "straight-kurtis" },
    { name: "Uma Palazzo Pants", cat: "bottom-wear", price: 899, mrp: 1499, seed: 50, sizes: SIZES_BOTTOM, colors: [3, 5], fabric: "Rayon", pattern: "Solid", occasion: "Casual", fit: "Relaxed", neck: "", sleeve: "", collections: ["office-edit"], sub: "casual-bottoms" },
    { name: "Veda Flared Pants", cat: "bottom-wear", price: 999, mrp: 1599, seed: 51, sizes: SIZES_BOTTOM, colors: [2, 0], fabric: "Crepe", pattern: "Solid", occasion: "Office", fit: "A-Line", neck: "", sleeve: "" },
    { name: "Wren Mini Skirt", cat: "skirts", price: 699, mrp: 1199, seed: 52, sizes: SIZES_DRESS, colors: [1, 4], fabric: "Denim", pattern: "Solid", occasion: "Casual", fit: "Slim", neck: "", sleeve: "", onSale: true },
    { name: "Xara Sequin Top", cat: "tops", price: 1199, mrp: 1999, seed: 53, sizes: SIZES_BOTTOM, colors: [0, 5], fabric: "Polyester", pattern: "Sequin", occasion: "Party", fit: "Slim", neck: "Round Neck", sleeve: "Short Sleeve", collections: ["party-edit"], trending: true },
    { name: "Yara Linen Dress", cat: "dresses", price: 1699, mrp: 2699, seed: 54, sizes: SIZES_DRESS, colors: [2, 3], fabric: "Linen", pattern: "Solid", occasion: "Vacation", fit: "Relaxed", neck: "Square Neck", sleeve: "Short Sleeve", isNew: true },
    { name: "Zella Wrap Top", cat: "tops", price: 749, mrp: 1199, seed: 55, sizes: SIZES_BOTTOM, colors: [4, 1], fabric: "Viscose", pattern: "Solid", occasion: "Brunch", fit: "Regular", neck: "V Neck", sleeve: "3/4 Sleeve" },
  ];
  productDefs.push(...westernDefs);

  // Fill remaining to 42+ with repeats under sale/other categories
  const extra: PDef[] = [
    { name: "Summer Sale Kurta Set", cat: "sale", price: 499, mrp: 999, seed: 56, sizes: SIZES_DRESS, colors: [1, 4], fabric: "Cotton", pattern: "Printed", occasion: "Casual", fit: "Regular", onSale: true },
    { name: "Festive Sale Anarkali", cat: "sale", price: 1499, mrp: 2999, seed: 57, sizes: SIZES_DRESS, colors: [0, 2], fabric: "Georgette", pattern: "Zari Work", occasion: "Festive", fit: "A-Line", onSale: true },
    { name: "Casual Sale Co-ord", cat: "sale", price: 999, mrp: 1899, seed: 58, sizes: SIZES_DRESS, colors: [3, 4], fabric: "Rayon", pattern: "Solid", occasion: "Casual", fit: "Regular", onSale: true },
    { name: "Office Sale Shirt", cat: "sale", price: 799, mrp: 1499, seed: 59, sizes: SIZES_BOTTOM, colors: [2, 5], fabric: "Polyester", pattern: "Solid", occasion: "Office", fit: "Regular", onSale: true },
    { name: "New Arrival Midi Dress", cat: "new-arrivals", price: 1799, mrp: 2799, seed: 60, sizes: SIZES_DRESS, colors: [1, 3], fabric: "Crepe", pattern: "Floral", occasion: "Brunch", fit: "A-Line", isNew: true, featured: true },
    { name: "New Arrival Crop Top", cat: "new-arrivals", price: 449, mrp: 799, seed: 61, sizes: SIZES_BOTTOM, colors: [4], fabric: "Cotton", pattern: "Solid", occasion: "Casual", fit: "Slim", isNew: true },
  ];
  productDefs.push(...extra);

  const usedSlugs = new Set<string>();
  const createdProductIds: string[] = [];

  for (let i = 0; i < productDefs.length; i++) {
    const d = productDefs[i];
    let slug = slugify(d.name);
    if (usedSlugs.has(slug)) slug = `${slug}-${i}`;
    usedSlugs.add(slug);

    const colorObjs = [...new Map(
      (d.colors ?? [0]).map((ci) => COLORS[ci % COLORS.length]).map((c) => [c.name, c])
    ).values()];
    const images = pickImages(d.seed);
    const catId = catIds.get(d.cat) ?? null;
    const subId = d.sub ? catIds.get(d.sub) ?? null : null;

    const product = await prisma.product.upsert({
      where: { slug },
      update: {
        name: d.name, price: d.price, mrp: d.mrp ?? d.price * 2,
        isFeatured: !!d.featured, isTrending: !!d.trending, isBestSeller: !!d.best,
        isNewArrival: !!d.isNew, isOnSale: !!d.onSale, status: "published",
      },
      create: {
        name: d.name,
        slug,
        sku: `RV-${String(i + 1).padStart(4, "0")}`,
        brand: "ROSÉVA",
        shortDescription: d.desc ?? `${d.name} — crafted with care by ROSÉVA.`,
        description:
          `${d.name} is part of the ROSÉVA ${d.cat.replace(/-/g, " ")} collection. ` +
          `Designed for the modern woman who values elegance, comfort and effortless style. ` +
          `Fabric: ${d.fabric ?? "Premium"}. Perfect for ${d.occasion ?? "everyday"} occasions. ` +
          `Machine wash cold, gentle cycle. Do not bleach. Iron on low heat.`,
        price: d.price,
        mrp: d.mrp ?? Math.round(d.price * 1.6),
        categoryId: catId,
        subcategoryId: subId,
        fabric: d.fabric, pattern: d.pattern, occasion: d.occasion, fit: d.fit,
        neckType: d.neck || null, sleeveType: d.sleeve || null,
        washCare: "Machine wash cold, gentle cycle. Do not bleach. Iron on low heat.",
        modelDetails: "Model is 5'6\" and wears size M",
        weight: 0.3 + (i % 5) * 0.1,
        dimensions: "30 × 25 × 5 cm",
        hsnCode: "6204",
        gstRate: 5,
        tags: [d.cat.replace(/-/g, " "), d.fabric?.toLowerCase() ?? "", d.occasion?.toLowerCase() ?? ""].filter(Boolean),
        colors: colorObjs,
        options: [
          { name: "Size", values: d.sizes ?? SIZES_DRESS },
          { name: "Color", values: colorObjs.map((c) => c.name) },
        ],
        isFeatured: !!d.featured, isTrending: !!d.trending, isBestSeller: !!d.best,
        isNewArrival: !!d.isNew, isOnSale: !!d.onSale,
        status: "published",
        stock: 40 + ((i * 13) % 60),
        ratingAvg: 3.8 + ((i * 7) % 12) / 10,
        ratingCount: 4 + ((i * 11) % 40),
        soldCount: (i * 17) % 120,
        seoTitle: `${d.name} | ROSÉVA`,
        seoDescription: d.desc ?? `Buy ${d.name} online at ROSÉVA — premium women's fashion.`,
      },
    });
    createdProductIds.push(product.id);

    // idempotent: clear children before re-creating
    await prisma.productVariant.deleteMany({ where: { productId: product.id } });
    await prisma.productImage.deleteMany({ where: { productId: product.id } });
    await prisma.collectionProduct.deleteMany({ where: { productId: product.id } });

    // images
    for (let k = 0; k < images.length; k++) {
      await prisma.productImage.create({
        data: { productId: product.id, url: images[k], alt: `${d.name} — view ${k + 1}`, isPrimary: k === 0, sortOrder: k, colorName: colorObjs[k % colorObjs.length].name },
      });
    }

    // variants: size × color (cap combos for sanity)
    const sizes = d.sizes ?? SIZES_DRESS;
    const combos = sizes.flatMap((s) => colorObjs.map((c) => ({ s, c })));
    for (let k = 0; k < combos.length; k++) {
      const { s, c } = combos[k];
      await prisma.productVariant.create({
        data: {
          productId: product.id,
          size: s,
          color: c.name,
          sku: `RV-${String(i + 1).padStart(4, "0")}-${s}-${c.name.slice(0, 3).toUpperCase()}`,
          price: d.onSale || d.price < (d.mrp ?? 0) ? d.price : null,
          stock: 3 + ((i * 31 + k * 7) % 25),
          imageUrl: images[k % images.length],
        },
      });
    }

    // collection membership
    for (const cname of d.collections ?? []) {
      const cid = collIds.get(cname);
      if (cid) {
        await prisma.collectionProduct.upsert({
          where: { collectionId_productId: { collectionId: cid, productId: product.id } },
          update: {},
          create: { collectionId: cid, productId: product.id },
        });
      }
    }
    // auto membership for rule collections
    if (d.isNew) {
      const cid = collIds.get("new-in");
      if (cid) await prisma.collectionProduct.upsert({
        where: { collectionId_productId: { collectionId: cid, productId: product.id } },
        update: {}, create: { collectionId: cid, productId: product.id },
      });
    }
    if (d.best) {
      const cid = collIds.get("best-sellers-collection");
      if (cid) await prisma.collectionProduct.upsert({
        where: { collectionId_productId: { collectionId: cid, productId: product.id } },
        update: {}, create: { collectionId: cid, productId: product.id },
      });
    }
    if (d.onSale) {
      const cid = collIds.get("sale-collection");
      if (cid) await prisma.collectionProduct.upsert({
        where: { collectionId_productId: { collectionId: cid, productId: product.id } },
        update: {}, create: { collectionId: cid, productId: product.id },
      });
    }
    if ((d.mrp ?? 0) > 0 && d.price <= 499) {
      const cid = collIds.get("under-499");
      if (cid) await prisma.collectionProduct.upsert({
        where: { collectionId_productId: { collectionId: cid, productId: product.id } },
        update: {}, create: { collectionId: cid, productId: product.id },
      });
    }
  }
  console.log(`Products: ${createdProductIds.length}`);

  // ---------- Coupons ----------
  const coupons = [
    { code: "ROSEVA10", type: "percent", value: 10, minOrderValue: 999, maxDiscount: 500 },
    { code: "WELCOME50", type: "fixed", value: 50, minOrderValue: 499 },
    { code: "FREESHIP", type: "free_shipping", value: 0, minOrderValue: 1499 },
  ];
  for (const c of coupons) {
    await prisma.coupon.upsert({
      where: { code: c.code },
      update: c,
      create: { ...c, expiresAt: new Date(Date.now() + 90 * 864e5) },
    });
  }

  // ---------- Banners ----------
  await prisma.banner.deleteMany({});
  const bannerDefs = [
    { title: "New Season Edit", subtitle: "Fresh silhouettes, timeless grace", image: "/demo/hero-1-desktop.svg", mobileImage: "/demo/hero-1-mobile.svg", link: "/category/new-arrivals", linkText: "Shop New In", position: "home-hero", sortOrder: 0 },
    { title: "Ethnic Festive", subtitle: "Handcrafted elegance for every celebration", image: "/demo/hero-2-desktop.svg", mobileImage: "/demo/hero-2-mobile.svg", link: "/category/ethnic-wear", linkText: "Explore Ethnic", position: "home-hero", sortOrder: 1 },
    { title: "Western Icons", subtitle: "Modern silhouettes, understated luxury", image: "/demo/hero-3-desktop.svg", mobileImage: "/demo/hero-3-mobile.svg", link: "/category/western-wear", linkText: "Shop Western", position: "home-hero", sortOrder: 2 },
    { title: "Ethnic Wear", image: "/demo/ethnic-banner.svg", link: "/category/ethnic-wear", position: "ethnic", sortOrder: 0 },
    { title: "Western Wear", image: "/demo/western-banner.svg", link: "/category/western-wear", position: "western", sortOrder: 0 },
    { title: "End of Season Sale", subtitle: "Up to 50% off", image: "/demo/sale-banner.svg", link: "/category/sale", position: "promotional", sortOrder: 0 },
  ];
  for (const b of bannerDefs) {
    await prisma.banner.create({ data: b }).catch(() => {});
  }

  // ---------- Homepage ----------
  const home = await prisma.page.upsert({
    where: { slug: "home" },
    update: { status: "published" },
    create: { title: "Home", slug: "home", type: "system", status: "published", seoTitle: "ROSÉVA — Women's Fashion | Beautifully You." },
  });
  await prisma.pageSection.deleteMany({ where: { pageId: home.id } });
  const sections: { type: string; title?: string; subtitle?: string; content?: Prisma.InputJsonValue; sortOrder: number; isVisible?: boolean }[] = [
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
      data: { pageId: home.id, type: s.type, title: s.title ?? null, subtitle: s.subtitle ?? null, content: s.content ?? Prisma.JsonNull, sortOrder: s.sortOrder, isVisible: s.isVisible ?? true },
    });
  }

  // ---------- Info pages ----------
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
    { slug: "size-guide", title: "Size Guide", type: "system", sections: [
      { type: "size-guide" },
    ]},
    { slug: "lookbook", title: "Lookbook", type: "system", sections: [
      { type: "lookbook" },
    ]},
    { slug: "privacy-policy", title: "Privacy Policy", sections: [{ type: "rich-text", content: { html: `<h2>Privacy Policy</h2><p>ROSÉVA respects your privacy. We collect only the information needed to process your orders and improve your experience.</p><h3>Information We Collect</h3><p>Name, contact details, delivery address, and order history.</p><h3>How We Use It</h3><p>To fulfil orders, communicate with you, and send order updates. We never sell your data.</p>` } }]},
    { slug: "terms", title: "Terms & Conditions", sections: [{ type: "rich-text", content: { html: `<h2>Terms & Conditions</h2><p>By using ROSÉVA you agree to these terms. All products are subject to availability. Prices are in INR and include applicable taxes unless stated otherwise.</p><h3>Orders</h3><p>Orders are confirmed on successful payment or COD booking. We may cancel orders with pricing or stock errors.</p>` } }]},
    { slug: "shipping-policy", title: "Shipping Policy", sections: [{ type: "rich-text", content: { html: `<h2>Shipping Policy</h2><p>We ship across India via trusted courier partners. Orders are dispatched within 24–48 hours.</p><h3>Charges</h3><p>Flat ₹79 shipping, free on orders above ₹999. COD available with nominal charges where applicable.</p>` } }]},
    { slug: "returns-policy", title: "Return & Refund Policy", sections: [{ type: "rich-text", content: { html: `<h2>Return & Refund Policy</h2><p>Easy 7-day returns on unused items with original tags. Initiate returns from your order page or contact us.</p><h3>Refunds</h3><p>Refunds are processed to the original payment method within 5–7 business days after we receive the item.</p>` } }]},
    { slug: "cancellation-policy", title: "Cancellation Policy", sections: [{ type: "rich-text", content: { html: `<h2>Cancellation Policy</h2><p>Orders can be cancelled before dispatch by contacting us. Once shipped, our return policy applies.</p>` } }]},
  ];
  for (const p of pageDefs) {
    const page = await prisma.page.upsert({
      where: { slug: p.slug },
      update: { status: "published" },
      create: { title: p.title, slug: p.slug, type: p.type ?? "custom", status: "published", showInFooter: true },
    });
    await prisma.pageSection.deleteMany({ where: { pageId: page.id } });
    for (let i = 0; i < p.sections.length; i++) {
      const s = p.sections[i];
      await prisma.pageSection.create({
        data: { pageId: page.id, type: s.type, title: s.title ?? null, content: s.content ?? Prisma.JsonNull, sortOrder: i, isVisible: true },
      });
    }
  }

  // ---------- Blog ----------
  const posts = [
    { title: "5 Ethnic Looks for This Festive Season", slug: "festive-ethnic-looks", excerpt: "From anarkalis to kurta sets — how to dress for every celebration.", content: "<p>Festive season calls for rich fabrics, intricate embroidery and silhouettes that move...</p>" },
    { title: "Building a Capsule Wardrobe for Work", slug: "capsule-wardrobe-work", excerpt: "Elegant office wear essentials that work harder than you do.", content: "<p>A well-planned work wardrobe saves time and money...</p>" },
    { title: "Fabric Guide: Georgette vs Crepe vs Chiffon", slug: "fabric-guide", excerpt: "Understanding fabrics so you always pick the right one.", content: "<p>Choosing the right fabric changes everything...</p>" },
    { title: "How to Style Co-ord Sets for Every Occasion", slug: "styling-coords", excerpt: "One set, endless looks — the co-ord edit.", content: "<p>Co-ord sets are the ultimate lazy-day luxury...</p>" },
  ];
  for (const p of posts) {
    await prisma.blogPost.upsert({
      where: { slug: p.slug },
      update: {},
      create: { ...p, author: "ROSÉVA Editorial", status: "published", publishedAt: new Date(), image: "/demo/hero-1-desktop.svg" },
    });
  }

  // ---------- Size guides ----------
  await prisma.sizeGuide.upsert({
    where: { id: "seed-size-guide-1" },
    update: {},
    create: {
      id: "seed-size-guide-1",
      name: "Women's Apparel",
      isDefault: true,
      rows: [
        { size: "XS", bust: "32", waist: "26", hips: "35", length: "38" },
        { size: "S", bust: "34", waist: "28", hips: "37", length: "39" },
        { size: "M", bust: "36", waist: "30", hips: "39", length: "40" },
        { size: "L", bust: "38", waist: "32", hips: "41", length: "41" },
        { size: "XL", bust: "40", waist: "34", hips: "43", length: "42" },
        { size: "XXL", bust: "42", waist: "36", hips: "45", length: "43" },
        { size: "3XL", bust: "44", waist: "38", hips: "47", length: "44" },
      ],
    },
  });
  await prisma.sizeGuide.upsert({
    where: { id: "seed-size-guide-2" },
    update: {},
    create: {
      id: "seed-size-guide-2",
      name: "Bottom Wear",
      rows: [
        { size: "XS", waist: "26", hips: "35", inseam: "27" },
        { size: "S", waist: "28", hips: "37", inseam: "27" },
        { size: "M", waist: "30", hips: "39", inseam: "28" },
        { size: "L", waist: "32", hips: "41", inseam: "28" },
        { size: "XL", waist: "34", hips: "43", inseam: "29" },
        { size: "XXL", waist: "36", hips: "45", inseam: "29" },
      ],
    },
  });

  // ---------- Navigation ----------
  const navDefs: { label: string; url: string; location: string; sortOrder: number; parent?: string; children?: { label: string; url: string }[] }[] = [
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
    // footer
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
  await prisma.navigationItem.deleteMany({});
  for (const n of navDefs) {
    const row = await prisma.navigationItem.create({
      data: { label: n.label, url: n.url, location: n.location, sortOrder: n.sortOrder },
    });
    for (let i = 0; i < (n.children?.length ?? 0); i++) {
      await prisma.navigationItem.create({
        data: { label: n.children![i].label, url: n.children![i].url, location: n.location, parentId: row.id, sortOrder: i },
      });
    }
  }

  // ---------- Sample reviews (pending — admin approves before display) ----------
  await prisma.review.deleteMany({ where: { status: "pending" } });
  for (let i = 0; i < Math.min(4, createdProductIds.length); i++) {
    await prisma.review.create({
      data: {
        productId: createdProductIds[i * 5],
        customerName: ["Priya S.", "Ananya R.", "Kavya M.", "Ritu K."][i],
        rating: 4 + (i % 2),
        title: "Beautiful quality",
        comment: "Loved the fabric and fit. Would definitely recommend!",
        status: "pending",
        isVerifiedPurchase: false,
      },
    });
  }

  // ---------- Media library seeds ----------
  const demoFiles = ["hero-1-desktop.svg","hero-2-desktop.svg","hero-3-desktop.svg","ethnic-banner.svg","western-banner.svg","sale-banner.svg","under499.svg","under999.svg","under1499.svg"];
  for (const f of demoFiles) {
    await prisma.mediaAsset.upsert({
      where: { id: `seed-media-${f}` },
      update: {},
      create: { id: `seed-media-${f}`, url: `/demo/${f}`, name: f, type: "image", folder: "banners", alt: f.replace(/-/g, " ") },
    }).catch(() => {});
  }

  console.log("Seed complete.");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
