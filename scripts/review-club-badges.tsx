import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";
import { ClubCrestArt } from "../src/app/club-crest";
import { CLUB_BADGE_SHAPES, getClubBadgeDesign } from "../src/lib/game";

const names = ["Hartlepool Mariners", "Wolverhampton Wanderers", "Northbridge Athletic", "St. Cuthbert's Town",
  "Harbour City", "Royal Borough United", "Eastfield Rovers", "東京 フットボール クラブ", "Westminster Albion", "North Coast Borough"];
async function main() {
const tiles = await Promise.all(CLUB_BADGE_SHAPES.map(async (shape, index) => {
  const name = names[index];
  const colors: [string, string] = [["#17604a", "#e0b65a"], ["#6d2548", "#e0c8ac"], ["#234877", "#ead8a2"]][index % 3] as [string,string];
  const badge = { ...getClubBadgeDesign("review-" + index, colors, 1890 + index * 3), shape };
  const svg = renderToStaticMarkup(<ClubCrestArt club={{ id: "review-" + index, name, shortName: name, colors, badge }}/>);
  const data = await sharp(Buffer.from(svg)).resize(128, 136).png().toBuffer();
  return { input: data, left: 20 + (index % 5) * 152, top: 18 + Math.floor(index / 5) * 160 };
}));
await sharp({ create: { width: 780, height: 338, channels: 4, background: "#12231d" } })
  .composite(tiles).png().toFile("reports/club-badge-contact-sheet.png");
}
void main();
