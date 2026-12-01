// Generates local SVG demo images for ROSÉVA seed data.
// Fashion-editorial style gradient placeholders with garment silhouettes.
import { mkdirSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "demo");
mkdirSync(root, { recursive: true });

const palettes = [
  ["#78364D", "#E8B4C3", "#F4DCE3"], // burgundy/rose
  ["#4A2C3A", "#D6B98C", "#F4DCE3"], // deep plum/gold
  ["#986779", "#E8B4C3", "#FFF9F3"], // mauve
  ["#5C3040", "#C9A96A", "#F4DCE3"], // wine/champagne
  ["#78364D", "#D6B98C", "#FFF3E8"], // burgundy/champagne
  ["#8E4A5F", "#E8B4C3", "#FDF6F0"], // rosewood
  ["#3E2430", "#B98CA8", "#F4DCE3"], // espresso/rose
  ["#6B3A4E", "#D9C7A7", "#FFF9F3"], // berry/sand
];

const garments = [
  // dress
  (c1, c2) => `<path d="M180 90 L140 130 L120 320 Q200 350 280 320 L260 130 Z" fill="${c2}" opacity=".9"/>
    <path d="M180 90 Q200 70 220 90 L240 130 L120 130 Z" fill="${c1}"/>
    <path d="M150 130 Q200 150 250 130" stroke="${c1}" stroke-width="4" fill="none"/>`,
  // kurta / long top
  (c1, c2) => `<path d="M160 80 L120 120 L105 340 Q200 365 295 340 L280 120 L240 80 Z" fill="${c1}"/>
    <path d="M160 80 Q200 100 240 80 L240 105 Q200 125 160 105 Z" fill="${c2}"/>
    <line x1="200" y1="105" x2="200" y2="350" stroke="${c2}" stroke-width="3" opacity=".6"/>`,
  // co-ord / shirt
  (c1, c2) => `<path d="M150 90 L115 115 L95 300 L160 300 L160 130 L240 130 L240 300 L305 300 L285 115 L250 90 Q200 115 150 90 Z" fill="${c1}"/>
    <path d="M160 130 L200 160 L240 130" stroke="${c2}" stroke-width="5" fill="none"/>
    <circle cx="200" cy="180" r="5" fill="${c2}"/><circle cx="200" cy="215" r="5" fill="${c2}"/>`,
  // anarkali (flared)
  (c1, c2) => `<path d="M165 85 L135 120 L95 360 Q200 395 305 360 L265 120 L235 85 Z" fill="${c1}"/>
    <path d="M165 85 Q200 105 235 85 L235 110 Q200 130 165 110 Z" fill="${c2}"/>
    <path d="M120 200 Q200 225 280 200 M105 280 Q200 310 295 280" stroke="${c2}" stroke-width="3" fill="none" opacity=".7"/>`,
  // skirt / bottom
  (c1, c2) => `<path d="M140 140 L260 140 L300 360 Q200 390 100 360 Z" fill="${c1}"/>
    <rect x="140" y="125" width="120" height="18" rx="6" fill="${c2}"/>
    <path d="M160 160 L240 160 M145 220 L255 220 M135 290 L265 290" stroke="${c2}" stroke-width="3" opacity=".6"/>`,
  // crop top / blouse
  (c1, c2) => `<path d="M150 110 L118 132 L140 210 L175 200 L175 140 L225 140 L225 200 L260 210 L282 132 L250 110 Q200 135 150 110 Z" fill="${c1}"/>
    <path d="M175 140 L200 165 L225 140" stroke="${c2}" stroke-width="4" fill="none"/>`,
  // jacket / ethnic outer
  (c1, c2) => `<path d="M150 85 L112 110 L92 330 L158 330 L158 125 L242 125 L242 330 L308 330 L288 110 L250 85 Q200 110 150 85 Z" fill="${c1}"/>
    <path d="M158 125 L200 155 L242 125 L242 145 L200 175 L158 145 Z" fill="${c2}"/>
    <path d="M112 110 L150 85 L165 115 L130 140 Z" fill="${c2}" opacity=".8"/>`,
];

function svg(index, label) {
  const [c1, c2, c3] = palettes[index % palettes.length];
  const g = garments[index % garments.length];
  const w = 800, h = 1000;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${c3}"/><stop offset="1" stop-color="${c2}" stop-opacity=".55"/>
    </linearGradient>
    <linearGradient id="fig" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c1}" stop-opacity=".85"/>
    </linearGradient>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#bg)"/>
  <ellipse cx="400" cy="880" rx="210" ry="26" fill="${c1}" opacity=".18"/>
  <g transform="translate(200,120) scale(1)">
    ${g("url(#fig)", c2)}
  </g>
  <text x="400" y="940" font-family="Georgia, serif" font-size="30" fill="${c1}" text-anchor="middle" letter-spacing="6" opacity=".75">ROSÉVA</text>
  <text x="400" y="975" font-family="Arial, sans-serif" font-size="15" fill="${c1}" text-anchor="middle" letter-spacing="4" opacity=".5">${label}</text>
</svg>`;
}

// Generate product pool: 8 garment styles x 8 palettes = 64 images
let n = 0;
for (let p = 0; p < palettes.length; p++) {
  for (let g = 0; g < garments.length; g++) {
    n++;
    writeFileSync(join(root, `product-${String(n).padStart(2, "0")}.svg`), svg(n, `STYLE ${String(n).padStart(2, "0")}`));
  }
}

// Hero/banner images (wide + portrait)
function banner(i, w, h, label) {
  const [c1, c2, c3] = palettes[i % palettes.length];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs><linearGradient id="b${i}" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="${c1}"/><stop offset=".55" stop-color="${c2}" stop-opacity=".7"/><stop offset="1" stop-color="${c3}"/>
  </linearGradient></defs>
  <rect width="${w}" height="${h}" fill="url(#b${i})"/>
  <circle cx="${w * 0.82}" cy="${h * 0.3}" r="${Math.min(w, h) * 0.28}" fill="#fff" opacity=".08"/>
  <circle cx="${w * 0.12}" cy="${h * 0.85}" r="${Math.min(w, h) * 0.2}" fill="#fff" opacity=".06"/>
</svg>`;
}

const banners = [
  ["hero-1-desktop.svg", 1920, 900, "NEW SEASON"],
  ["hero-1-mobile.svg", 900, 1200, "NEW SEASON"],
  ["hero-2-desktop.svg", 1920, 900, "ETHNIC EDIT"],
  ["hero-2-mobile.svg", 900, 1200, "ETHNIC EDIT"],
  ["hero-3-desktop.svg", 1920, 900, "WESTERN ICONS"],
  ["hero-3-mobile.svg", 900, 1200, "WESTERN ICONS"],
  ["ethnic-banner.svg", 1600, 700, "ETHNIC WEAR"],
  ["western-banner.svg", 1600, 700, "WESTERN WEAR"],
  ["sale-banner.svg", 1600, 700, "END OF SEASON"],
  ["under499.svg", 1200, 800, "UNDER ₹499"],
  ["under999.svg", 1200, 800, "UNDER ₹999"],
  ["under1499.svg", 1200, 800, "UNDER ₹1,499"],
];
banners.forEach(([name, w, h, label], i) => {
  writeFileSync(join(root, name), banner(i + 1, w, h, label));
});

// Category tile images (portrait)
const cats = ["kurta-sets","kurtis","tops","crop-tops","jeans","dresses","co-ord-sets","ethnic-wear","western-wear","party-wear","casual-wear","office-wear","bottom-wear","anarkali-sets","palazzo-sets","shirts","trousers","skirts","new-arrivals","best-sellers","sale"];
cats.forEach((c, i) => {
  writeFileSync(join(root, `cat-${c}.svg`), svg(i * 3 + 5, c.replace(/-/g, " ").toUpperCase()));
});

console.log(`Generated ${n} product images, ${banners.length} banners, ${cats.length} category images in ${root}`);
