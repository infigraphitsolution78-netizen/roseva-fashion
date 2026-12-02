// Consolidate categories to exactly 6. Reassigns products, prunes the rest,
// fixes nav/footer links, adds redirects. Safe to re-run.
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const KEEP: { name: string; slug: string; image: string; sortOrder: number }[] = [
  { name: "Kurta Sets", slug: "kurta-sets", image: "/demo/cat-kurta-sets.svg", sortOrder: 0 },
  { name: "Short Kurti", slug: "short-kurti", image: "/demo/cat-kurtis.svg", sortOrder: 1 },
  { name: "Co-ord Sets", slug: "co-ord-sets", image: "/demo/cat-co-ord-sets.svg", sortOrder: 2 },
  { name: "Dresses", slug: "dresses", image: "/demo/cat-dresses.svg", sortOrder: 3 },
  { name: "Traditional", slug: "traditional", image: "/demo/cat-ethnic-wear.svg", sortOrder: 4 },
  { name: "Sarees", slug: "sarees", image: "/demo/cat-palazzo-sets.svg", sortOrder: 5 },
];

// old slug (or child slug) -> retained slug. Unmapped => ambiguous => categoryId null.
const MAP: Record<string, string> = {
  "kurta-sets": "kurta-sets",
  "kurtis": "short-kurti", "straight-kurtis": "short-kurti", "a-line-kurtis": "short-kurti",
  "co-ord-sets": "co-ord-sets",
  "dresses": "dresses", "maxi-dresses": "dresses", "midi-dresses": "dresses", "gowns": "dresses",
  "ethnic-wear": "traditional", "festive-ethnic": "traditional", "everyday-ethnic": "traditional",
  "anarkali-sets": "traditional", "palazzo-sets": "traditional",
  "sarees": "sarees",
};

async function main() {
  const all = await prisma.category.findMany({ include: { children: true } });
  const bySlug = new Map(all.map((c) => [c.slug, c]));

  // 1. Upsert the 6 categories
  const keepIds = new Map<string, string>();
  for (const k of KEEP) {
    const row = await prisma.category.upsert({
      where: { slug: k.slug },
      update: { name: k.name, image: k.image, sortOrder: k.sortOrder, isActive: true, isFeatured: true, parentId: null },
      create: {
        name: k.name, slug: k.slug, image: k.image, sortOrder: k.sortOrder,
        isActive: true, isFeatured: true, parentId: null,
        seoTitle: `${k.name} — ROSÉVA`,
        seoDescription: `Shop ${k.name.toLowerCase()} online at ROSÉVA.`,
      },
    });
    keepIds.set(k.slug, row.id);
  }

  // 2. Reassign products
  const products = await prisma.product.findMany({
    select: { id: true, name: true, categoryId: true, subcategoryId: true, category: { select: { slug: true } }, subcategory: { select: { slug: true } } },
  });
  let moved = 0, uncategorized = 0;
  const ambiguous: string[] = [];
  const slugToId = new Map([...all.map((c) => [c.slug, c.id] as const), ...KEEP.map((k) => [k.slug, keepIds.get(k.slug)!] as const)]);
  for (const p of products) {
    const curSlug = p.subcategory?.slug ?? p.category?.slug ?? "";
    const mapped = MAP[curSlug];
    const targetId = mapped ? keepIds.get(mapped)! : null;
    const newSubId = p.subcategory ? null : null; // subcategories all removed
    if (!mapped) {
      uncategorized++;
      if (p.category || p.subcategory) ambiguous.push(`${p.name} (was ${curSlug || "none"})`);
      if (p.categoryId || p.subcategoryId) {
        await prisma.product.update({ where: { id: p.id }, data: { categoryId: null, subcategoryId: null } });
        moved++;
      }
      continue;
    }
    const newCatId = targetId!;
    const newSubIdVal = null;
    if (p.categoryId !== newCatId || p.subcategoryId !== newSubIdVal) {
      await prisma.product.update({ where: { id: p.id }, data: { categoryId: newCatId, subcategoryId: newSubIdVal } });
      moved++;
    }
  }

  // Name-based rescue for ambiguous products (saree/kurti/dress keywords)
  const leftovers = await prisma.product.findMany({
    where: { categoryId: null },
    select: { id: true, name: true, tags: true },
  });
  let rescued = 0;
  for (const p of leftovers) {
    const hay = `${p.name} ${JSON.stringify(p.tags ?? "")}`.toLowerCase();
    let slug: string | null = null;
    if (/saree|sari/.test(hay)) slug = "sarees";
    else if (/kurti/.test(hay)) slug = "short-kurti";
    else if (/kurta|anarkali|palazzo|lehenga|ethnic|festive/.test(hay)) slug = p.name.toLowerCase().includes("kurta") ? "kurta-sets" : "traditional";
    else if (/co-?ord|co-ord|matching/.test(hay)) slug = "co-ord-sets";
    else if (/dress|gown|maxi|midi/.test(hay)) slug = "dresses";
    if (slug) {
      await prisma.product.update({ where: { id: p.id }, data: { categoryId: keepIds.get(slug)! } });
      rescued++;
    }
  }

  // 3. Delete subcategories then unwanted parents
  const keepCatIds = new Set(KEEP.map((k) => keepIds.get(k.slug)!));
  const toDelete = all.filter((c) => !keepCatIds.has(c.id));
  // children of kept slugs that aren't in KEEP (e.g. none expected) also deleted
  await prisma.category.deleteMany({ where: { id: { in: toDelete.filter((c) => c.parentId).map((c) => c.id) } } });
  await prisma.category.deleteMany({ where: { id: { in: toDelete.filter((c) => !c.parentId).map((c) => c.id) } } });
  // deactivate anything left not in keep (safety)
  await prisma.category.updateMany({ where: { id: { notIn: [...keepCatIds] } }, data: { isActive: false } });

  // 4. Fix navigation items: remap category URLs, drop unmappable
  const navItems = await prisma.navigationItem.findMany();
  for (const n of navItems) {
    const m = n.url.match(/^\/category\/([a-z0-9-]+)\/?$/);
    if (!m) continue;
    const mapped = MAP[m[1]];
    if (mapped) {
      await prisma.navigationItem.update({ where: { id: n.id }, data: { url: `/category/${mapped}` } });
    } else {
      // unmappable category link → point to /shop
      await prisma.navigationItem.update({ where: { id: n.id }, data: { url: "/shop" } });
    }
  }
  // Rename Ethnic Wear/Wester Wear style parents to match retained cats
  await prisma.navigationItem.updateMany({ where: { label: "Ethnic Wear" }, data: { label: "Traditional", url: "/category/traditional" } });

  // 5. Redirects for removed category slugs
  for (const [oldSlug, newSlug] of Object.entries(MAP)) {
    if (oldSlug === newSlug) continue;
    await prisma.redirect.upsert({
      where: { fromPath: `/category/${oldSlug}` },
      update: { toPath: `/category/${newSlug}`, isActive: true },
      create: { fromPath: `/category/${oldSlug}`, toPath: `/category/${newSlug}`, isActive: true },
    }).catch(async () => {
      const ex = await prisma.redirect.findFirst({ where: { fromPath: `/category/${oldSlug}` } });
      if (ex) await prisma.redirect.update({ where: { id: ex.id }, data: { toPath: `/category/${newSlug}`, isActive: true } });
      else await prisma.redirect.create({ data: { fromPath: `/category/${oldSlug}`, toPath: `/category/${newSlug}` } });
    });
  }

  const finalCats = await prisma.category.findMany({ orderBy: { sortOrder: "asc" }, select: { name: true, slug: true, isActive: true } });
  console.log("Products moved:", moved, "| rescued by name:", rescued, "| uncategorized remaining:", uncategorized);
  if (ambiguous.length) console.log("Ambiguous (now uncategorized, needs manual review):\n - " + ambiguous.slice(0, 40).join("\n - "));
  console.log("Final categories:", JSON.stringify(finalCats, null, 1));
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
