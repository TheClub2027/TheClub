
"use client";
import StadiumDistrictArt from "./stadium-district-art";
import { memo, useId } from "react";
import type { Club } from "@/lib/game";
import { projectBroadcastGround, stadiumBroadcastSeed } from "@/lib/broadcast-projection";
import { getStandDesign, getConnectedStandBounds, STAND_STRUCTURES, type StandDesignId } from "@/lib/stadium-designs";
import type { Draft } from "./stadium-architect";

type Point = [number, number, number];
const points = (vertices: Point[]) => vertices.map(([x,z,h]) => {
  const p = projectBroadcastGround(x,z,h); return p.x.toFixed(2)+","+p.y.toFixed(2);
}).join(" ");
const SIDES = ["north","east","south","west"] as const;
type Side = typeof SIDES[number];
const local = (side: Side, u: number, depth: number, height: number): Point =>
  side === "north" ? [u,-37-depth,height] : side === "south" ? [u,37+depth,height]
    : side === "east" ? [55+depth,u,height] : [-55-depth,u,height];

/** Club-specific broadcast illustration. The foreground stand is below the camera. */
function ClubBroadcastArtwork({ club, draft }: { club: Club; draft: Draft }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g,"");
  const seed = stadiumBroadcastSeed(club.id);
  const rand = (n: number) => (stadiumBroadcastSeed(club.id+":"+n)%1000)/1000;
  const roof = id+"roof", sky = id+"sky", grass = id+"grass", crowd = id+"crowd";
  const stand = (side: Side, index: number) => {
    const tiers = Math.max(1, Math.min(4,draft.standTiers[side]));
    const design = getStandDesign(draft.standDesigns[side] as StandDesignId);
    const structure = STAND_STRUCTURES[design.profile];
    const length = side === "north" || side === "south" ? 55 : 37;
    const bounds = getConnectedStandBounds(side, length, draft.cornerStands);
    const depth = 6 + tiers * 4 * structure.rowFactor;
    const height = 2 + tiers * (2.8 + structure.riserHeight);
    const color = draft.standSeatColors[side] ?? club.colors[0];
    const facade = draft.standFacades[side] ?? "";
    const wall = facade.includes("Brick") ? "#89543c" : facade.includes("glass") ? "#496776" : "#78818a";
    const p = (u: number,d: number,h: number) => local(side,u,d,h);
    const roofed = draft.standRoofs[side] !== "Open sky";
    const rows = tiers * 7;
    return <g key={side}>
      <polygon points={points([p(bounds.min,depth,0),p(bounds.max,depth,0),p(bounds.max,depth,height+1),p(bounds.min,depth,height+1)])} fill={wall} stroke="#354550" strokeWidth="1.2"/>
      {Array.from({length:Math.floor(length/2)},(_,i) => {
        const u=bounds.min+i*4+1;
        if (u+2.5 > bounds.max) return null;
        return <polygon key={i} points={points([p(u,depth-.05,1),p(u+2.5,depth-.05,1),p(u+2.5,depth-.05,height-1),p(u,depth-.05,height-1)])} fill={i%4===0?"#b7a177":"#527383"} stroke="#b9c3c4" strokeWidth=".5"/>;
      })}
      {Array.from({length:rows},(_,i) => {
        const d=i/rows*depth, next=(i+1)/rows*depth;
        const h=1+i/rows*height, upper=1+(i+1)/rows*height;
        return <g key={i}>
          <polygon points={points([p(bounds.min,d,h),p(bounds.max,d,h),p(bounds.max,next,upper),p(bounds.min,next,upper)])} fill={color} stroke="#34484b" strokeWidth=".5"/>
          {(() => {
            // Batch individual seats and spectators into paths to keep the camera responsive.
            const seatPaths: string[] = [], aislePaths: string[] = [];
            const shirts: string[][] = Array.from({length: 6}, () => []);
            const heads: string[][] = Array.from({length: 3}, () => []);
            const clothes = [club.colors[0], club.colors[1], "#e0d2b5", "#344c61", "#a64e42", "#818e89"];
            const path = (vertices: Point[]) => "M" + vertices.map(([x,z,height]) => {
              const q = projectBroadcastGround(x,z,height);
              return q.x.toFixed(1) + " " + q.y.toFixed(1);
            }).join("L") + "Z";
            const rowDepth = next-d;
            for (let u=bounds.min+.3, j=0; u+.55<bounds.max; u+=.82, j++) {
              if (j%12===0) {
                aislePaths.push(path([p(u,d,h+.03),p(u+.7,d,h+.03),p(u+.7,next,upper+.03),p(u,next,upper+.03)]));
                continue;
              }
              const v=rand(index*100000+i*1000+j);
              seatPaths.push(path([p(u,d+rowDepth*.1,h+.06),p(u+.65,d+rowDepth*.1,h+.06),p(u+.65,next-rowDepth*.12,upper+.06),p(u,next-rowDepth*.12,upper+.06)]));
              if (v > .76) continue;
              const tone=Math.floor(rand(index*100000+i*1000+j+400000)*clothes.length);
              const mid=d+rowDepth*.56, level=h+(upper-h)*.56;
              shirts[tone].push(path([p(u+.1,mid,level+.05),p(u+.55,mid,level+.05),p(u+.48,mid,level+.73),p(u+.17,mid,level+.73)]));
              const headTone=Math.floor(rand(index*100000+i*1000+j+800000)*3);
              heads[headTone].push(path([p(u+.2,mid,level+.73),p(u+.44,mid,level+.73),p(u+.44,mid,level+1.05),p(u+.2,mid,level+1.05)]));
            }
        return <g><path d={seatPaths.join("")} fill={color} stroke="#334a49" strokeWidth=".35"/>
              <path d={seatPaths.join("")} fill={"url(#"+id+"spectators)"} opacity=".22"/>
              <path d={aislePaths.join("")} fill="#a3a295"/>
              {shirts.map((paths,j) => <path key={j} d={paths.join("")} fill={clothes[j]} stroke="#26333a" strokeWidth=".22"/>)}
              {heads.map((paths,j) => <path key={j} d={paths.join("")} fill={["#c79772","#e0b18b","#76523e"][j]}/>)}
            </g>;
          })()}
        </g>;
      })}
      {Array.from({length:tiers-1},(_,i) => {
        const d=(i+1)/tiers*depth, h=1+(i+1)/tiers*height;
        return <g key={i} data-stadium-concourse={i+1}>
          <polygon points={points([p(bounds.min,d-.35,h-.85),p(bounds.max,d-.35,h-.85),p(bounds.max,d-.35,h+.15),p(bounds.min,d-.35,h+.15)])} fill="#58616a" stroke="#343e45" strokeWidth=".55"/>
          <polyline points={points([p(bounds.min,d-.4,h+.25),p(bounds.max,d-.4,h+.25)])} stroke="#c1b7a0" strokeWidth="1" fill="none"/>
        </g>;
      })}
      {side === "north" && <g data-stadium-sign={side}>
        <polygon points={points([p(-18,-.65,.3),p(18,-.65,.3),p(18,-.65,1.7),p(-18,-.65,1.7)])} fill={club.colors[0]} stroke={club.colors[1]} strokeWidth=".8"/>
        <text x="500" y={projectBroadcastGround(0,-36.35,1).y} dominantBaseline="central" textAnchor="middle" fontFamily="Arial, sans-serif" fontSize="5.5" fontWeight="600" fill="#fff" stroke="#15252c" strokeWidth=".5" paintOrder="stroke">{(draft.standNames[side] ?? club.stadium.name).toUpperCase()}</text>
      </g>}
      {(side === "east" || side === "west") && (() => {
        const name=(draft.standNames[side] ?? club.stadium.name).toUpperCase();
        const span=14;
        const a=projectBroadcastGround(...p(-span,-.65,1)), b=projectBroadcastGround(...p(span,-.65,1));
        const left=a.x<=b.x?a:b, right=a.x<=b.x?b:a;
        const angle=Math.atan2(right.y-left.y,right.x-left.x)*180/Math.PI;
        const center=projectBroadcastGround(...p(0,-.65,1));
        const width=Math.hypot(right.x-left.x,right.y-left.y)*.9;
        return <g data-stadium-sign={side}>
          <polygon points={points([p(-span,-.65,.3),p(span,-.65,.3),p(span,-.65,1.7),p(-span,-.65,1.7)])} fill={club.colors[0]} stroke={club.colors[1]} strokeWidth=".65"/>
          <text transform={"translate("+center.x+" "+center.y+") rotate("+angle+")"} dominantBaseline="central" textAnchor="middle" fontFamily="Arial, sans-serif" fontSize={Math.min(4,width/Math.max(1,name.length)*1.65)} fontWeight="600" fill="#fff" stroke="#15252c" strokeWidth=".5" paintOrder="stroke">{name}</text>
        </g>;
      })()}
      {roofed && side !== "south" && <g data-stadium-roof={draft.standRoofs[side]}>
      {Array.from({length:Math.floor(length/5)},(_,i) => {
          const u=bounds.min+i*10;
          if (u > bounds.max) return null;
          return <polyline key={i} points={points([p(u,depth,height),p(u,depth,height+3.5),p(u,depth*.15,height+3)])} fill="none" stroke="#495b68" strokeWidth="1.6"/>;
        })}
        {draft.standRoofs[side] === "Wave canopy" ?
          Array.from({length:24},(_,i) => {
            const u=bounds.min+(bounds.max-bounds.min)*i/24, v=bounds.min+(bounds.max-bounds.min)*(i+1)/24;
            const h=(n:number) => Math.sin(n*Math.PI/6)*1.35;
            return <polygon key={i} points={points([p(u,depth+1,height+3.6+h(i)),p(v,depth+1,height+3.6+h(i+1)),p(v,depth*.17,height+3+h(i+1)),p(u,depth*.17,height+3+h(i))])} fill={"url(#"+roof+")"} stroke="#657987" strokeWidth=".65"/>;
          }) :
          <polygon points={points([p(bounds.min-1,depth+1,height+3.6),p(bounds.max+1,depth+1,height+3.6),p(bounds.max+1,depth*.17,height+3),p(bounds.min-1,depth*.17,height+3)])} fill={draft.standRoofs[side]==="Glazed shell"?"#829da9":"url(#"+roof+")"} stroke="#657987" strokeWidth="1.3"/>}
        {Array.from({length:Math.floor(length/4)},(_,i) => {
          const u=bounds.min+i*8;
          if (u > bounds.max) return null;
          const style=draft.standRoofs[side], v=Math.min(bounds.max,u+8);
          return <g key={i}>
            <polyline points={points([p(u,depth+1,height+3.7),p(u,depth*.17,height+3.1)])} fill="none" stroke="#748998" strokeWidth=".8"/>
            {(style==="Lattice roof" || style==="Cantilever") && <polyline points={points([p(u,depth,height+3.5),p(v,depth*.17,height+3),p(v,depth,height+3.5)])} fill="none" stroke="#b1bec2" strokeWidth=".85"/>}
            {style==="Glazed shell" && <polyline points={points([p(u,depth*.6,height+3.4),p(v,depth*.6,height+3.4)])} fill="none" stroke="#c7d7db" strokeWidth="1.1"/>}
            {style==="Retractable roof" && <polyline points={points([p(u,depth*.35,height+3.2),p(v,depth*.35,height+3.2)])} fill="none" stroke="#d2d8d7" strokeWidth="1.1"/>}
          </g>;
        })}
      </g>}
      {Array.from({length:Math.floor(length/5)},(_,i) => {
        const u=bounds.min+i*10+1;
        if (u+8 > bounds.max || (side !== "south" && u < 15 && u+8 > -15)) return null;
        return <polygon key={i} points={points([p(u,-.5,.25),p(u+8,-.5,.25),p(u+8,-.5,1.1),p(u,-.5,1.1)])} fill={[club.colors[0],"#203f58","#a78b42","#e0d9c4"][(i+seed)%4]} stroke="#d1d7d2" strokeWidth=".35"/>;
      })}
    </g>;
  };
  const corners = () => (["northWest","northEast","southWest","southEast"] as const).map(corner => {
    if (!draft.cornerStands[corner]) return null;
    const north = corner.startsWith("north"), west = corner.endsWith("West");
    const sx = west ? -1 : 1, sz = north ? -1 : 1;
    const a = draft.standTiers[north ? "north" : "south"];
    const b = draft.standTiers[west ? "west" : "east"];
    const colorA = draft.standSeatColors[north ? "north" : "south"];
    const colorB = draft.standSeatColors[west ? "west" : "east"];
    const dimensions = (side: Side, tiers: number) => {
      const design = getStandDesign(draft.standDesigns[side] as StandDesignId);
      const structure = STAND_STRUCTURES[design.profile];
      return { depth: 6 + tiers*4*structure.rowFactor, height: 2 + tiers*(2.8+structure.riserHeight) };
    };
    const first = dimensions(north ? "north" : "south", a);
    const second = dimensions(west ? "west" : "east", b);
    const pos = (t: number, row: number): Point => {
      const angle = t * Math.PI / 2;
      const radius = 7 + row * (first.depth + (second.depth-first.depth)*t);
      const height = 1 + row*(first.height + (second.height-first.height)*t);
      return [sx*(48 + radius*Math.sin(angle)), sz*(30 + radius*Math.cos(angle)), height];
    };
    const seatPaths: string[][] = [[], []];
    const aislePaths: string[] = [];
    const path = (vertices: Point[]) => "M" + points(vertices).replaceAll(" ", "L") + "Z";
    for (let row=0; row<18; row++) {
      const r=(row+.12)/18, next=(row+.84)/18;
      const radius=7+(first.depth+second.depth)/2*r;
      const count=Math.max(10,Math.round(radius*Math.PI/2/.85));
      for (let seat=0; seat<count; seat++) {
        const t=(seat+.09)/count, u=(seat+.86)/count;
        const shape=path([pos(t,r),pos(u,r),pos(u,next),pos(t,next)]);
        if (seat%12===0) aislePaths.push(shape);
        else seatPaths[t<.5?0:1].push(shape);
      }
    }
    return <g key={corner} data-stadium-corner={corner}>{Array.from({length:14},(_,row) => Array.from({length:8},(_,segment) => {
      const t=segment/8, u=(segment+1)/8, r=row/14, next=(row+1)/14;
      return <polygon key={row+":"+segment} points={points([pos(t,r),pos(u,r),pos(u,next),pos(t,next)])} fill={segment<4?colorA:colorB} stroke="#405052" strokeWidth=".45"/>;
    }))}<path d={seatPaths[0].join("")} fill={colorA} stroke="#344648" strokeWidth=".28"/>
      <path d={seatPaths[1].join("")} fill={colorB} stroke="#344648" strokeWidth=".28"/>
      <path d={aislePaths.join("")} fill="#a8a697" stroke="#5e6965" strokeWidth=".25"/></g>;
  });
  const line = (coords: Point[]) => <polyline points={points(coords)} fill="none" stroke="#e8eddb" strokeWidth="1.6" strokeLinejoin="round"/>;
  return <svg className="club-broadcast-artwork" viewBox="0 0 1000 560" aria-label={club.stadium.name+" club-specific stadium broadcast illustration"} role="img">
    <defs>
      <linearGradient id={sky} x2="0" y2="1"><stop stopColor="#547d9e"/><stop offset="1" stopColor="#d5d4c1"/></linearGradient>
      <linearGradient id={roof} x2="0" y2="1"><stop stopColor="#b1bdc3"/><stop offset=".5" stopColor="#798c98"/><stop offset="1" stopColor="#465767"/></linearGradient>
      <linearGradient id={grass} x2="0" y2="1"><stop stopColor="#50863b"/><stop offset="1" stopColor="#39702c"/></linearGradient>
      <pattern id={crowd} width="5" height="4" patternUnits="userSpaceOnUse"><rect width="5" height="4" fill="#344b4e"/><circle cx="1" cy="1" r="1" fill="#c3b9a3"/><circle cx="3.5" cy="2.5" r=".9" fill={club.colors[0]}/><path d="M0 3h2" stroke="#8299a5" strokeWidth="1"/></pattern>
      <pattern id={id+"turf"} width="310" height="90" patternUnits="userSpaceOnUse"><image href="/scenes/pitch-turf-texture.webp" width="310" height="90" preserveAspectRatio="none"/></pattern>
      <pattern id={id+"spectators"} width="135" height="30" patternUnits="userSpaceOnUse"><image href="/scenes/crowd-seating-texture.webp" width="135" height="30" preserveAspectRatio="none"/></pattern>
    </defs>
    <rect width="1000" height="560" fill={"url(#"+sky+")"}/>
    <StadiumDistrictArt clubId={club.id} setting={draft.siteSetting ?? "Suburban campus"} capacity={draft.capacity} />
    <rect y="192" width="1000" height="368" fill="#65765b"/>
    {corners()}{stand("north",0)}{stand("west",3)}{stand("east",1)}
    <polygon points={points([[-54,-35,0],[54,-35,0],[54,35,0],[-54,35,0]])} fill={"url(#"+grass+")"} stroke="#7a9b52" strokeWidth="2"/>
    <polygon points={points([[-54,-35,0],[54,-35,0],[54,35,0],[-54,35,0]])} fill={"url(#"+id+"turf)"} opacity=".68"/>
    {Array.from({length:12},(_,i) => i%2===0 && <polygon key={i} points={points([[-54+i*9,-35,.04],[-45+i*9,-35,.04],[-45+i*9,35,.04],[-54+i*9,35,.04]])} fill="#79a94c" opacity=".52"/>)}
    {line([[-52.5,-34,.08],[52.5,-34,.08],[52.5,34,.08],[-52.5,34,.08],[-52.5,-34,.08]])}
    {line([[0,-34,.08],[0,34,.08]])}
    <ellipse cx={projectBroadcastGround(0,0).x} cy={projectBroadcastGround(0,0).y} rx="2.5" ry="1.5" fill="#eef0dc"/>
    {[-1,1].map(sign => {
      const spot = projectBroadcastGround(sign*41.5,0,.08);
      const arc = Array.from({length:33},(_,i) => {
        const theta = -Math.acos(5.5/9.15) + i/32*2*Math.acos(5.5/9.15);
        return [sign*(41.5-9.15*Math.cos(theta)),9.15*Math.sin(theta),.08] as Point;
      });
      return <g key={sign}><ellipse cx={spot.x} cy={spot.y} rx="2.1" ry="1.3" fill="#eef0dc"/>{line(arc)}</g>;
    })}
    {[-1,1].flatMap(sx => [-1,1].map(sz => <g key={sx+":"+sz}>{line(Array.from({length:13},(_,i) => {
      const t=i/12*Math.PI/2;
      return [sx*(52.5-Math.cos(t)),sz*(34-Math.sin(t)),.08] as Point;
    }))}</g>))}

    {line(Array.from({length:49},(_,i)=>[9.15*Math.cos(i*Math.PI/24),9.15*Math.sin(i*Math.PI/24),.08] as Point))}
    {([-1,1] as const).map(sign => <g key={sign}>
      {line([[sign*52.5,-20.16,.08],[sign*36,-20.16,.08],[sign*36,20.16,.08],[sign*52.5,20.16,.08]])}
      {line([[sign*52.5,-9.16,.08],[sign*47,-9.16,.08],[sign*47,9.16,.08],[sign*52.5,9.16,.08]])}
      <polygon points={points([[sign*52.5,-3.66,0],[sign*54.5,-3.66,0],[sign*54.5,-3.66,2.44],[sign*52.5,-3.66,2.44]])} fill="#b9c5c5" fillOpacity=".45" stroke="#e2e8e2" strokeWidth="1"/>
      <polygon points={points([[sign*52.5,-3.66,2.44],[sign*52.5,3.66,2.44],[sign*54.5,3.66,2.44],[sign*54.5,-3.66,2.44]])} fill="#ced8d4" fillOpacity=".42" stroke="#f0f1df" strokeWidth="1.2"/>
      {Array.from({length:9},(_,i) => {
        const z=-3.66+i*7.32/8;
        return <polyline key={i} points={points([[sign*52.5,z,2.44],[sign*54.5,z,2.44],[sign*54.5,z,0]])} fill="none" stroke="#d2dedb" strokeWidth=".55" opacity=".8"/>;
      })}
      {Array.from({length:5},(_,i) => {
        const h=i*2.44/4;
        return <polyline key={i} points={points([[sign*52.5,-3.66,h],[sign*54.5,-3.66,h],[sign*54.5,3.66,h],[sign*52.5,3.66,h]])} fill="none" stroke="#d2dedb" strokeWidth=".55" opacity=".8"/>;
      })}
      <polygon points={points([[sign*52.5,-3.66,0],[sign*52.5,-3.66,2.44],[sign*52.5,3.66,2.44],[sign*52.5,3.66,0]])} fill="none" stroke="#f0f1df" strokeWidth="1.4"/>
    </g>)}
    {Array.from({length:club.stadium.floodlights},(_,i) => {
      const x= i%2 ? 1020-i*11 : -20+i*11;
      return <g key={i}><path d={"M"+x+" 225v-83"} stroke="#60717b" strokeWidth="3"/><rect x={x-10} y="136" width="20" height="8" rx="2" fill="#d5dfdf"/><path d={"M"+(x-7)+" 139h14"} stroke="#fffce2" strokeWidth="3"/></g>;
    })}
    <path d="M0 525 Q500 540 1000 525 V560 H0Z" fill="#344347"/>
    <path d="M0 528 Q500 543 1000 528" fill="none" stroke="#a4a99f" strokeWidth="3"/>
    <path d="M0 540 Q500 552 1000 540 V560 H0Z" fill={"url(#"+crowd+")"}/>
    <path d="M0 540 Q500 552 1000 540 V560 H0Z" fill={"url(#"+id+"spectators)"} opacity=".85"/>
  </svg>;
}

export default memo(ClubBroadcastArtwork);
