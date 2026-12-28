import { renderToStaticMarkup } from "react-dom/server";
import sharp, { type OverlayOptions } from "sharp";
import { mkdir, writeFile } from "node:fs/promises";
import { CLUB_OPTIONS } from "../src/lib/game";
import { ClubCrestArt } from "../src/app/club-crest";

async function main() {
const shapes = new Set<string>();
const emblems = new Set<string>();
const sample = [];
for (const club of CLUB_OPTIONS) {
  if (!shapes.has(club.badge.shape) || !emblems.has(club.badge.emblem)) {
    sample.push(club);
    shapes.add(club.badge.shape); emblems.add(club.badge.emblem);
  }
  if (sample.length === 24) break;
}
const width = 1200, height = 880, columns = 6, tileWidth = 200, tileHeight = 220;
const layers: OverlayOptions[] = [];
for (const [i, club] of sample.entries()) {
  const x = (i % columns) * tileWidth, y = Math.floor(i / columns) * tileHeight;
  const crest = await sharp(Buffer.from(renderToStaticMarkup(<ClubCrestArt club={club} />))).resize(100, 106).png().toBuffer();
  const escape = (s: string) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  const label = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="220"><rect x="5" y="5" width="190" height="210" rx="12" fill="#142820" stroke="#426454"/><text x="100" y="151" text-anchor="middle" font-family="Arial" font-size="12" font-weight="bold" fill="#f0f4df">${escape(club.name.length > 26 ? club.name.slice(0, 25) + "…" : club.name)}</text><text x="100" y="172" text-anchor="middle" font-family="Arial" font-size="10" fill="#a7c1b0">${escape(club.badge.shape + " · " + club.badge.emblem)}</text></svg>`);
  layers.push({ input: label, left: x, top: y }, { input: crest, left: x + 50, top: y + 29 });
}
const directory = "reports/official-crest-review";
await mkdir(directory, { recursive: true });
const result = await sharp({ create: { width, height, channels: 4, background: "#0b1712" } }).composite(layers).png().toBuffer();
await writeFile(directory + "/badge-collection.png", result);
}
main().catch(error => { console.error(error); process.exitCode = 1; });
