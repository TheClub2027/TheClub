import type { StadiumSiteSetting } from "./game";
import { stadiumBroadcastSeed } from "./broadcast-projection";

export type DistrictBuilding = {
  x: number; base: number; width: number; height: number; kind: "terrace" | "house" | "warehouse" | "hotel" | "station" | "office" | "shop";
  wall: string; roof: string; seed: number;
};
export type StadiumDistrict = { buildings: DistrictBuilding[]; trees: { x: number; base: number; height: number }[]; setting: StadiumSiteSetting };

/** Generate a stable street skyline in the broadcast camera's 1000 × 560 frame.
 * Building types follow the saved site setting and the ground's scale. */
export function getStadiumDistrictArt(id: string, setting: StadiumSiteSetting, capacity: number): StadiumDistrict {
  const random = (n: number) => {
    let value = stadiumBroadcastSeed(id + ":district:" + n);
    value = Math.imul(value ^ (value >>> 16), 0x7feb352d);
    value = Math.imul(value ^ (value >>> 15), 0x846ca68b);
    return ((value ^ (value >>> 16)) >>> 0) / 4294967296;
  };
  const urban = ["Dense terraces", "Railway quarter", "Market streets", "Industrial fringe", "Riverside mills", "Harbour edge", "Waterside quay"].includes(setting);
  const walls = ["#a56045", "#c49b73", "#92553e", "#c6b28c", "#92745c", "#ae8067", "#b7b5a3"];
  const roofs = ["#515863", "#66594d", "#555b56", "#746356"];
  const buildings: DistrictBuilding[] = [];
  let x = -30, n = 0;
  while (x < 1030) {
    let kind: DistrictBuilding["kind"] = urban ? (random(n+10) > .45 ? "terrace" : "shop") : "house";
    if (setting === "Industrial fringe" || setting === "Riverside mills") kind = random(n+12) > .52 ? "warehouse" : "terrace";
    if (setting === "Railway quarter" && n % 6 === 2) kind = "station";
    if ((setting === "Harbour edge" || setting === "Waterside quay") && n % 5 === 1) kind = "warehouse";
    if (capacity >= 18000 && n % 9 === 3) kind = "hotel";
    if (capacity >= 42000 && n % 11 === 5) kind = "office";
    const large = ["warehouse", "station", "hotel", "office"].includes(kind);
    const width = large ? 48 + random(n+22)*27 : 17 + random(n+22)*17;
    const height = kind === "office" ? 62 + random(n+32)*35 : kind === "hotel" ? 40 + random(n+32)*18
      : kind === "warehouse" || kind === "station" ? 22 + random(n+32)*12 : 15 + random(n+32)*17;
    buildings.push({ x, base: 180 + random(n+42)*17, width, height, kind, wall: walls[Math.floor(random(n+52)*walls.length)], roof: roofs[Math.floor(random(n+62)*roofs.length)], seed: n });
    x += width + (urban ? 1 + random(n+72)*4 : 9 + random(n+72)*14); n++;
  }
  const trees = Array.from({length: urban ? 23 : 48}, (_,i) => ({
    x: random(500+i)*1040-20, base: 167+random(600+i)*34, height: 10+random(700+i)*18
  })).sort((a,b) => a.base-b.base);
  return { buildings, trees, setting };
}
