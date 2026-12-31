"use client";
import StadiumDistrictArt from "./stadium-district-art";
import { ClubCrestArt } from "./club-crest";
import { getMainStadiumStand } from "@/lib/stadium-main-stand";
import { getStadiumSignLayout } from "@/lib/stadium-sign-layout";
import { isStadiumTreeClearOfRoads } from "@/lib/stadium-tree-clearance";
import { useId } from "react";
import type { Club } from "@/lib/game";
import { getConnectedStandBounds, getStandDesign, STAND_STRUCTURES, type StandDesignId } from "@/lib/stadium-designs";

type Point = [number, number, number];
const project = ([x, y, z]: Point) => [320 + (x - z) * 1.38, 186 + (x + z) * .43 - y * 1.65];
const polygon = (points: Point[]) => points.map(p => project(p).join(",")).join(" ");
function hash(value: string) {
  let n = 2166136261;
  for (const char of value) n = Math.imul(n ^ char.charCodeAt(0), 16777619);
  return n >>> 0;
}

/** A club-specific ground illustration remains available without WebGL. */
export default function ClubGroundArtwork({ club, fillFrame = false }: { club: Club; fillFrame?: boolean }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const seed = hash(club.id);
  const random = (n: number) => (hash(club.id + ":" + n) % 1000) / 1000;
  const sides = ["north", "west", "east", "south"] as const;
  const sidePoint = (side: typeof sides[number], u: number, v: number, y: number): Point =>
    side === "north" ? [u, y, -37-v] : side === "south" ? [u, y, 37+v]
      : side === "west" ? [-55-v, y, u] : [55+v, y, u];
  const corners = club.stadium.cornerStands ?? {northWest: club.stadium.corners, northEast: club.stadium.corners, southWest: club.stadium.corners, southEast: club.stadium.corners};
  const dimensions = (side: typeof sides[number]) => {
    const tiers = Math.max(1, Math.min(4, club.stadium.standTiers?.[side] ?? club.stadium.tiers));
    const design = getStandDesign((club.stadium.standDesigns?.[side] ?? "heritage-pavilion") as StandDesignId);
    const structure = STAND_STRUCTURES[design.profile];
    const wall = design.profile === "giant-end";
    return { tiers: wall ? 1 : tiers, depth: 6 + (wall ? 1 : tiers) * 4 * structure.rowFactor,
      height: wall ? 2 + 4 * (2.8 + structure.riserHeight) : 2 + tiers * (2.8 + structure.riserHeight) };
  };
  const terrain = club.stadium.siteSetting ?? "Suburban campus";
  const mainStand = getMainStadiumStand(club.stadium.standTiers, club.stadium.tiers);
  return <svg className="club-ground-artwork" viewBox="0 0 640 345" preserveAspectRatio={fillFrame ? "xMidYMid slice" : "xMidYMid meet"} role="img" aria-label={club.stadium.name + " stadium illustration"}>
    <defs>
      <linearGradient id={id+"sky"} x2="0" y2="1"><stop stopColor="#779eb5"/><stop offset="1" stopColor="#d6e1db"/></linearGradient>
      <linearGradient id={id+"roof"} x2="0" y2="1"><stop stopColor="#b5c5ce"/><stop offset="1" stopColor="#657783"/></linearGradient>
      {sides.map(side => <pattern key={side} id={id+"seats"+side} width="4" height="4" patternUnits="userSpaceOnUse"><rect width="3" height="2.5" rx=".5" fill={club.stadium.standSeatColors?.[side] ?? club.colors[0]}/><path d="M0 3.5h4" stroke="#273635" strokeWidth=".7"/></pattern>)}
    </defs>
    <path d="M0 0h640v345H0z" fill={"url(#"+id+"sky)"}/>
    <path d="M0 114l80-18 83 9 75-16 86 16 94-11 103 12 119-17v256H0z" fill="#687c69"/>
    <g transform="translate(0 -25) scale(.64)"><StadiumDistrictArt clubId={club.id} setting={terrain} capacity={club.stadium.capacity} /></g>
    <polygon points={polygon([[-108,.2,-70],[108,.2,-70],[108,.2,70],[-108,.2,70]])} fill="#a5a7a2"/>
    <polygon points={polygon([[-103,.3,-66],[103,.3,-66],[103,.3,66],[-103,.3,66]])} fill="#777d7b"/>
    <polygon points={polygon([[-89,.5,-58],[89,.5,-58],[89,.5,58],[-89,.5,58]])} fill="#555f5b"/>
    <polygon points={polygon([[-55,.8,-37],[55,.8,-37],[55,.8,37],[-55,.8,37]])} fill="#548641"/>
    {Array.from({length: 6}, (_,i) => <polygon key={i} points={polygon([[-52.5+i*18,1,-34],[-43.5+i*18,1,-34],[-43.5+i*18,1,34],[-52.5+i*18,1,34]])} fill="#679a50"/>)}
    <g fill="none" stroke="#e0ead4" strokeWidth="1.2">
      <polygon points={polygon([[-52.5,1.2,-34],[52.5,1.2,-34],[52.5,1.2,34],[-52.5,1.2,34]])}/>
      <polyline points={polygon([[0,1.2,-34],[0,1.2,34]])}/>
      <polygon points={polygon([[-52.5,1.2,-20.16],[-36,1.2,-20.16],[-36,1.2,20.16],[-52.5,1.2,20.16]])}/>
      <polygon points={polygon([[52.5,1.2,-20.16],[36,1.2,-20.16],[36,1.2,20.16],[52.5,1.2,20.16]])}/>
      <polyline points={polygon(Array.from({length:33},(_,i) => [9*Math.cos(i*Math.PI/16),1.2,9*Math.sin(i*Math.PI/16)] as Point))}/>
    </g>
    {(["northWest","northEast","southWest","southEast"] as const).map(corner => {
      if (!corners[corner]) return null;
      const north = corner.startsWith("north"), west = corner.endsWith("West");
      const a = dimensions(north ? "north" : "south"), b = dimensions(west ? "west" : "east");
      const point = (t: number, row: number): Point => {
        const angle = t * Math.PI / 2, radius = 7 + row * (a.depth + (b.depth-a.depth)*t);
        return [(west ? -1 : 1)*(48 + radius*Math.sin(angle)), 1 + row*(a.height+(b.height-a.height)*t), (north ? -1 : 1)*(30 + radius*Math.cos(angle))];
      };
      const colorA = club.stadium.standSeatColors?.[north ? "north" : "south"] ?? club.colors[0];
      const colorB = club.stadium.standSeatColors?.[west ? "west" : "east"] ?? club.colors[0];
      return <g key={corner} data-stadium-corner={corner}>{Array.from({length: 18}, (_, row) => Array.from({length: 10}, (_, segment) => {
        const t=segment/10, u=(segment+1)/10, r=row/18, next=(row+1)/18;
        return <polygon key={row+":"+segment} points={polygon([point(t,r),point(u,r),point(u,next),point(t,next)])} fill={segment<5?colorA:colorB} stroke="#465952" strokeWidth=".4"/>;
      }))}</g>;
    })}
    {sides.map((side, si) => {
      const length = side === "north" || side === "south" ? 55 : 37;
      const { tiers, depth, height } = dimensions(side);
      const bounds = getConnectedStandBounds(side, length, corners);
      const a = (u:number,v:number,y:number) => sidePoint(side,u,v,y);
      const facade = club.stadium.standFacades?.[side] ?? "";
      const roofed = club.stadium.standRoofs?.[side] ? club.stadium.standRoofs[side] !== "Open sky" : (seed + si) % 5 !== 0;
      const wall = facade.toLowerCase().includes("glass") ? "#627d86" : facade.toLowerCase().includes("brick") ? "#936e58" : ["#886b54","#80827d","#756a5d"][(seed + si) % 3];
      return <g key={side}>
        <polygon points={polygon([a(bounds.min,depth,0),a(bounds.max,depth,0),a(bounds.max,depth,height),a(bounds.min,depth,height)])} fill={wall} stroke="#535a55" strokeWidth="1"/>
        {Array.from({length: Math.floor(length / 4)}, (_,i) => { const u = bounds.min + 2 + i*8; if (u+5 > bounds.max) return null; return <polygon key={i} points={polygon([a(u,depth+.05,1),a(u+5,depth+.05,1),a(u+5,depth+.05,height-1),a(u,depth+.05,height-1)])} fill="#526975" stroke="#acb1a9" strokeWidth=".5"/>; })}
        {(side === "south" || side === "east" || side === mainStand) && (() => {
          const { nameCenter, nameWidth, min: u1, max: u2 } = getStadiumSignLayout(side, bounds, height, side === mainStand);
          const edge = nameWidth / 2;
          const [left, y] = project(a(nameCenter-edge,depth+.2,height*.60));
          const [right, rightY] = project(a(nameCenter+edge,depth+.2,height*.60));
          const name = club.stadium.standNames?.[side] ?? club.stadium.name;
          const x = (left+right)/2, cy = (y+rightY)/2;
          const rawAngle = Math.atan2(rightY-y,right-left)*180/Math.PI;
          const angle = rawAngle > 90 ? rawAngle-180 : rawAngle < -90 ? rawAngle+180 : rawAngle;
          return <g>
            <polygon points={polygon([a(u1,depth+.15,height*.28),a(u2,depth+.15,height*.28),a(u2,depth+.15,height*.88),a(u1,depth+.15,height*.88)])} fill="#273c45" stroke="#a5aaa2" strokeWidth="1"/>
            <text x={x} y={cy} transform={"rotate("+angle+" "+x+" "+cy+")"} textAnchor="middle" dominantBaseline="central" fontFamily="Arial, sans-serif" fontWeight="600" fontSize={Math.min(7, Math.hypot(right-left,rightY-y)*1.5/Math.max(12,name.length))} fill="#f0e8d0">{name.toUpperCase()}</text>
          </g>;
        })()}
        {Array.from({length: tiers*3}, (_,i) => {
          const v = i/(tiers*3)*depth, next = (i+1)/(tiers*3)*depth;
          const y = 1+i/(tiers*3)*(height-1);
          return <polygon key={i} points={polygon([a(bounds.min,v,y),a(bounds.max,v,y),a(bounds.max,next,y+1),a(bounds.min,next,y+1)])} fill={"url(#"+id+"seats"+side+")"} stroke="#394a43" strokeWidth=".45"/>;
        })}
        {roofed && <polygon points={polygon([a(bounds.min-1,depth+1,height+3),a(bounds.max+1,depth+1,height+3),a(bounds.max+1,depth*.48,height+4),a(bounds.min-1,depth*.48,height+4)])} fill={"url(#"+id+"roof)"} stroke="#647680" strokeWidth="1"/>}
        {roofed && getStandDesign((club.stadium.standDesigns?.[side] ?? "heritage-pavilion") as StandDesignId).profile === "twin-span" &&
          [.58, .88].map(r => <polyline key={r} points={polygon([a(bounds.min, depth*r, height+4.4), a(bounds.max, depth*r, height+4.4)])} fill="none" stroke="#aebbb7" strokeWidth="1.2"/>)}
        {side === mainStand && (() => {
          const { direction, crest: { width: crestWidth, height: crestHeight }, crestCenter: u } = getStadiumSignLayout(side, bounds, height, true);
          const top = height * .58 + crestHeight / 2;
          const origin = project(a(u - direction * crestWidth / 2, depth + .22, top));
          const along = project(a(u - direction * crestWidth / 2 + direction, depth + .22, top));
          const down = project(a(u - direction * crestWidth / 2, depth + .22, top - 1));
          return <><polygon points={polygon([a(u-crestWidth/2-.12,depth+.18,top+.12),a(u+crestWidth/2+.12,depth+.18,top+.12),a(u+crestWidth/2+.12,depth+.18,top-crestHeight-.12),a(u-crestWidth/2-.12,depth+.18,top-crestHeight-.12)])} fill="#172722" stroke="#53665b" strokeWidth=".35"/><g data-mounted-club-crest="true" transform={"matrix("+[along[0]-origin[0],along[1]-origin[1],down[0]-origin[0],down[1]-origin[1],origin[0],origin[1]].join(" ")+")"}><svg width={crestWidth} height={crestHeight} viewBox="0 0 128 136"><ClubCrestArt club={club} /></svg></g></>;
        })()}
      </g>;
    })}
    {Array.from({length: 22},(_,i) => {
      // Plant trees outside the stadium apron in world coordinates.
      const side = i % 4, along = (Math.floor(i/4) - 2.5) * 25;
      const setback = 9 + random(i+300) * 12;
      const pos: Point = side === 0 ? [along,0,-70-setback] : side === 1 ? [along,0,70+setback]
        : side === 2 ? [-108-setback,0,along*.65] : [108+setback,0,along*.65];
      if (!isStadiumTreeClearOfRoads(pos[0], pos[2], 55, 37, 1)) return null;
      const [x,y] = project(pos), h=5+random(i+200)*5;
      return <g key={i}><path d={"M"+x+" "+y+"v-"+h} stroke="#62513d" strokeWidth="1.7"/>
        <ellipse cx={x} cy={y-h} rx={h*.63} ry={h*.72} fill={["#486b41","#68834b","#56784b"][i%3]}/>
        <ellipse cx={x-h*.18} cy={y-h*1.25} rx={h*.3} ry={h*.32} fill="#8ca369" opacity=".65"/>
      </g>;
    })}
  </svg>;
}
