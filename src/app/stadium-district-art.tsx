"use client";
import { memo } from "react";
import { getStadiumDistrictArt } from "@/lib/stadium-district-art";
import { clearOfIllustratedStadiumRoads } from "@/lib/stadium-tree-clearance";
import type { StadiumSiteSetting } from "@/lib/game";

function StadiumDistrictArt({ clubId, setting, capacity }: { clubId: string; setting: StadiumSiteSetting; capacity: number }) {
  const district = getStadiumDistrictArt(clubId, setting, capacity);
  return <g aria-hidden="true">
    {district.buildings.map(b => {
      const top = b.base - b.height, pitched = b.kind === "house" || b.kind === "terrace";
      const floors = Math.max(1, Math.floor(b.height / 9));
      const bays = Math.max(2, Math.floor(b.width / 8));
      return <g key={b.seed}>
        <rect x={b.x} y={top} width={b.width} height={b.height} fill={b.wall} stroke="#625849" strokeWidth=".7"/>
        <path d={"M"+(b.x+b.width-3)+" "+top+"v"+b.height} stroke="#624b3c" opacity=".5" strokeWidth="3"/>
        {pitched ? <>
          <path d={"M"+(b.x-2)+" "+top+"l"+(b.width/2+2)+" -"+Math.min(9,b.width*.26)+" "+(b.width/2+2)+" "+Math.min(9,b.width*.26)+"Z"} fill={b.roof} stroke="#45484a" strokeWidth=".7"/>
          <rect x={b.x+b.width*.72} y={top-7} width="3" height="6" fill={b.wall}/>
        </> : <rect x={b.x-1} y={top-2} width={b.width+2} height="3" fill={b.roof}/>}
        {Array.from({length:floors},(_,floor) => Array.from({length:bays},(_,bay) => {
          const x=b.x+3+bay*(b.width-7)/bays, y=top+3+floor*(b.height-4)/floors;
          const door=floor===floors-1 && bay===Math.floor(bays/2) && pitched;
          return <rect key={floor+":"+bay} x={x} y={y} width={door?3:Math.min(5,(b.width-7)/bays-1)} height={door?Math.min(8,b.height/floors-2):Math.min(5,b.height/floors-3)} fill={door?"#604b37":b.kind==="office"||b.kind==="hotel"?"#66818a":"#526c76"} stroke="#c6b99c" strokeWidth=".55"/>;
        }))}
        {(b.kind==="station" || b.kind==="shop" || b.kind==="hotel") && <rect x={b.x+2} y={b.base-7} width={b.width-4} height="2" fill={b.kind==="station"?"#426578":"#92704b"}/>}
        {b.kind==="station" && <path d={"M"+(b.x-3)+" "+(b.base-9)+"h"+(b.width+6)} stroke="#404e56" strokeWidth="2"/>}
      </g>;
    })}
    {district.trees.map((tree,i) => clearOfIllustratedStadiumRoads(tree.x, tree.base, tree.height * .38) && <g key={i}>
      <path d={"M"+tree.x+" "+tree.base+"v-"+(tree.height*.62)} stroke="#685441" strokeWidth="1.6"/>
      <ellipse cx={tree.x} cy={tree.base-tree.height*.72} rx={tree.height*.34} ry={tree.height*.38} fill={["#52774c","#718c54","#446940","#84995a"][i%4]}/>
      <ellipse cx={tree.x-tree.height*.12} cy={tree.base-tree.height*.84} rx={tree.height*.18} ry={tree.height*.19} fill="#9bab70" opacity=".55"/>
    </g>)}
  </g>;
}
export default memo(StadiumDistrictArt);
