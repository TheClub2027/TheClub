import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";
import { ClubCrestArt } from "../src/app/club-crest";

const clubs = [
  ["Hartlepool Mariners", "#702a3a", "#e4be72"],
  ["Chorley Memorial Athletic", "#135445", "#f1c76e"],
  ["Wolverhampton Wanderers", "#d59b26", "#29251b"],
  ["Rochdale Albion", "#244b80", "#f0e6c5"],
  ["Mazar-i-Sharif Alborz SC", "#245d52", "#cda95d"],
  ["Santa Ana Estrella", "#613f88", "#e6bd69"],
  ["International Sporting Union", "#a02d37", "#f1e4b5"],
  ["Superlongunbrokenclubname", "#1b4266", "#e3ab48"],
];

async function main() {
  const tiles = await Promise.all(clubs.map(async ([name, primary, secondary], index) => {
    const svg = renderToStaticMarkup(<ClubCrestArt club={{ id: `review-club-${index}`, name,
      shortName: name, colors: [primary, secondary], foundedYear: 1880 + index * 7 }}/>);
    const crest = await sharp(Buffer.from(svg)).resize(144, 153).png().toBuffer();
    return { input: crest, left: (index % 4) * 220 + 38, top: Math.floor(index / 4) * 192 + 8 };
  }));
  const output = process.argv[2] ?? "club-badge-review.png";
  await sharp({ create: { width: 880, height: 384, channels: 4, background: "#13241f" } })
    .composite(tiles).png().toFile(output);
  process.stdout.write(output + "\n");
}
main().catch(error => { console.error(error); process.exitCode = 1; });
