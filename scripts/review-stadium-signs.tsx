import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";
import ClubGroundArtwork from "../src/app/club-ground-artwork";
import { getClubBadgeDesign } from "../src/lib/game";
import { ENGLISH_CLUB_SEEDS } from "../src/lib/league-pyramid";

async function main() {
  const clubs = ENGLISH_CLUB_SEEDS.slice(0, 4);
  const tiles = await Promise.all(clubs.map(async (seed, i) => {
    const club = { id: seed.short, name: seed.name, shortName: seed.name, colors: seed.colors,
      badge: getClubBadgeDesign(seed.short, seed.colors, 1890 + i),
      stadium: { name: seed.name + " Ground", capacity: seed.capacity, tiers: 2,
        standTiers: { north: i === 0 ? 3 : 1, south: i === 1 ? 3 : 1, east: i === 2 ? 3 : 1, west: i === 3 ? 3 : 1 },
        cornerStands: { northWest: true, northEast: true, southWest: true, southEast: true },
        standNames: { north: "North Stand", south: "South Stand", east: "East Stand", west: "West Stand" },
        siteSetting: "Dense terraces" } };
    const svg = renderToStaticMarkup(<ClubGroundArtwork club={club as React.ComponentProps<typeof ClubGroundArtwork>["club"]}/>);
    return { input: await sharp(Buffer.from(svg)).resize(640,345).png().toBuffer(), left: (i%2)*640, top: Math.floor(i/2)*345 };
  }));
  await sharp({create:{width:1280,height:690,channels:4,background:"#142821"}}).composite(tiles).png().toFile("reports/stadium-sign-review.png");
}
main().catch(error => { console.error(error); process.exitCode = 1; });
