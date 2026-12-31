import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import sharp, { type OverlayOptions } from "sharp";
import { ClubCrestArt } from "../src/app/club-crest";
import { getClubBadgeDesign } from "../src/lib/game";
import { mkdir } from "node:fs/promises";

const clubs = [
  ["harbour-athletic", "Harbour Athletic", "#194a78", "#e6c263"],
  ["northbridge-city", "Northbridge City", "#ac2438", "#f0e5ce"],
  ["westmoor-rovers", "Westmoor Rovers", "#15734e", "#e6e4d5"],
  ["eastford-town", "Eastford Town", "#542e78", "#e5b942"],
  ["redwick-united", "Redwick United", "#a72730", "#e6d7b7"],
  ["lakeside-vale", "Lakeside Vale", "#226e85", "#e2d6a0"],
  ["stonefield-fc", "Stonefield FC", "#293c52", "#d8b45c"],
  ["crownford", "Crownford", "#e3b735", "#233c62"],
];
async function main() {
  const layers: OverlayOptions[] = [];
  for (let i = 0; i < clubs.length; i++) {
    const [id, name, primary, secondary] = clubs[i];
    const colors: [string, string] = [primary, secondary];
    const badge = getClubBadgeDesign(id, colors, 1890 + i * 7);
    const svg = renderToStaticMarkup(React.createElement(ClubCrestArt, { club: { id, name, shortName: name, colors, badge } }));
    const input = await sharp(Buffer.from(svg)).resize(128, 136).png().toBuffer();
    layers.push({ input, left: (i % 4) * 170 + 21, top: Math.floor(i / 4) * 160 + 12 });
  }
  await mkdir("artifacts", { recursive: true });
  await sharp({create: {width: 680, height: 320, channels: 4, background: "#172820"}})
    .composite(layers).png().toFile("artifacts/club-crest-preview.png");
}
main().catch(error => { console.error(error); process.exitCode = 1; });
