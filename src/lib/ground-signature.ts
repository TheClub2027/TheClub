import type { StadiumArchitecture } from "./game";
import { stadiumCharacterSeed } from "./stadium-character";

export type GroundSignature = { name:string; material:string; feature:string; setting:string; rhythm:number; seed:number };
const SIGNATURES:Record<StadiumArchitecture,{name:string;material:string;feature:string}> = {
  "Dockside steel":{name:"Dockside gantries",material:"Galvanised steel",feature:"Exposed gantry frames"},
  "Clocktower brick":{name:"Clocktower quarter",material:"Warm brick",feature:"Clock and masonry piers"},
  "Foundry arches":{name:"Foundry arcade",material:"Industrial brick",feature:"Repeated arch frames"},
  "Riverside glass":{name:"Riverside lantern",material:"Tinted glass",feature:"Glazed fins"},
  "Hilltop terraces":{name:"Terrace ridge",material:"Weathered concrete",feature:"Stepped parapets"},
  "Railway truss":{name:"Railway lattice",material:"Riveted steel",feature:"Diagonal trusses"},
  "Garden bowl":{name:"Garden pavilion",material:"Timber and stone",feature:"Pavilion beams"},
  "Civic colonnade":{name:"Civic colonnade",material:"Pale stone",feature:"Column rhythm"},
  "Lakeside canopy":{name:"Lakeside canopy",material:"Timber canopy",feature:"Canopy ribs"},
  "Market hall":{name:"Market frontage",material:"Brick and iron",feature:"Shopfront bays"},
  "Beacon tower":{name:"Beacon ground",material:"Concrete and steel",feature:"Beacon mast"},
  "Southbank lattice":{name:"Southbank lattice",material:"Painted steel",feature:"Lattice roof"}
};
export function getGroundSignature(id:string, architecture?:StadiumArchitecture, setting?:string, city?:string):GroundSignature {
  const seed=stadiumCharacterSeed(id+":signature");
  const base=SIGNATURES[architecture ?? "Civic colonnade"] ?? SIGNATURES["Civic colonnade"];
  return {...base,name:city ? city+" · "+base.name : base.name,setting:setting??"Suburban campus",rhythm:4+seed%4,seed};
}
