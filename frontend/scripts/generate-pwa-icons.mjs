// Generates the PWA / favicon icon set from the brand mark (brand-blue tile, open book,
// brand-yellow bookmark). Run: node scripts/generate-pwa-icons.mjs
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const BLUE = "#1D61FF";
const YELLOW = "#FFE500";

/** The book glyph drawn in a 64×64 box. */
const glyph = `
  <path d="M13 19.5c6.5-2.2 12.6-1.6 18 2v25c-5.4-3.6-11.5-4.2-18-2z" fill="#fff"/>
  <path d="M51 19.5c-6.5-2.2-12.6-1.6-18 2v25c5.4-3.6 11.5-4.2 18-2z" fill="#fff"/>
  <path d="M40 18.5h6.5v14l-3.25-2.4-3.25 2.4z" fill="${YELLOW}"/>`;

/** Rounded tile for favicons and the in-browser icon. */
const roundedSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="${BLUE}"/>${glyph}
</svg>`;

/** Full-bleed square with the glyph inside the 80% maskable safe zone (Android, iOS). */
const fullBleedSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" fill="${BLUE}"/>
  <g transform="translate(9.6 9.6) scale(0.7)">${glyph}</g>
</svg>`;

const root = path.resolve(import.meta.dirname, "..");
const iconsDir = path.join(root, "public", "icons");
await mkdir(iconsDir, { recursive: true });

const png = (svg, size) => sharp(Buffer.from(svg)).resize(size, size).png().toBuffer();

const outputs = [
  ["public/icons/icon-192.png", roundedSvg, 192],
  ["public/icons/icon-512.png", roundedSvg, 512],
  ["public/icons/maskable-512.png", fullBleedSvg, 512],
  ["app/apple-icon.png", fullBleedSvg, 180],
];
for (const [file, svg, size] of outputs) {
  await writeFile(path.join(root, file), await png(svg, size));
}
await writeFile(path.join(root, "app", "icon.svg"), roundedSvg.trim() + "\n");

// favicon.ico holding 16, 32 and 48 px PNGs (PNG-in-ICO is supported by every current browser).
const sizes = [16, 32, 48];
const images = await Promise.all(sizes.map((size) => png(roundedSvg, size)));
const header = Buffer.alloc(6 + 16 * images.length);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(images.length, 4);
let offset = header.length;
images.forEach((image, i) => {
  const entry = 6 + 16 * i;
  header.writeUInt8(sizes[i], entry);
  header.writeUInt8(sizes[i], entry + 1);
  header.writeUInt16LE(1, entry + 4);
  header.writeUInt16LE(32, entry + 6);
  header.writeUInt32LE(image.length, entry + 8);
  header.writeUInt32LE(offset, entry + 12);
  offset += image.length;
});
await writeFile(path.join(root, "app", "favicon.ico"), Buffer.concat([header, ...images]));

console.log("PWA icons written.");
