import * as THREE from "three";
import { clearOfStadiumStreets, isStadiumTreeClearOfRoads, planStadiumDistrictLots } from "../lib/stadium-tree-clearance";
import { getStadiumLandAccessRoads, type StadiumLandSide } from "../lib/stadium-facilities";
import type { StadiumSiteSetting } from "@/lib/game";

type ContextClub = {
  id: string;
  city: string;
  shortName?: string;
  sponsor?: string;
  reputation?: number;
  stadium?: { capacity: number };
  colors: [string, string];
};

export function addStadiumContext(
  scene: THREE.Scene,
  club: ContextClub,
  setting: StadiumSiteSetting,
  siteInnerX: number,
  siteInnerZ: number,
  placeTree: (x: number, z: number, scale: number) => void,
  existingTrees: { x: number; z: number; scale: number }[] = [],
  acquiredLand: readonly StadiumLandSide[] = [],
) {
  // The access roads are rendered by the campus scene. Include their footprints
  // here before placing district buildings and trees, even when a plot is empty.
  const accessRoads = acquiredLand.flatMap(side => getStadiumLandAccessRoads(siteInnerX, siteInnerZ, side));
  const roads: { x: number; z: number; width: number; depth: number }[] = [...accessRoads];
  const buildings: { x: number; z: number; width: number; depth: number }[] = [];
  const reserved: { x: number; z: number; width: number; depth: number }[] = [];
  const pendingBuildings: { landmark: boolean; footprint: { x: number; z: number; width: number; depth: number }; render: () => void }[] = [];
  const trees: { x: number; z: number; scale: number }[] = [...existingTrees];
  const addTree = (x: number, z: number, scale: number) => { trees.push({ x, z, scale }); };
  // Real town edges are a mix of warm brick, stone, painted shopfronts and
  // older industrial buildings. The former grey-heavy palette made every
  // club's surrounding district look like the same concrete model.
  const palette = ["#b96d50", "#d2b37c", "#788e69", "#c4a27c", "#805744", "#9c8a69", "#67838a", "#a66c47"];
  const roofPalette = ["#50443b", "#75624c", "#595b52", "#786050", "#3f514b", "#867252"];
  const seed = [...club.id].reduce((value, character) => Math.imul(value ^ character.charCodeAt(0), 16777619), 2166136261) >>> 0;
  const detail = (index: number) => {
    let value = Math.imul(seed ^ Math.imul(index + 1, 0x9e3779b1), 0x85ebca6b);
    value ^= value >>> 13;
    value = Math.imul(value, 0xc2b2ae35);
    return ((value ^ (value >>> 16)) >>> 0) % 11;
  };
  const clubStanding = club.reputation ?? 0;
  const groundCapacity = club.stadium?.capacity ?? 0;
  const majorTown = clubStanding >= 66 || groundCapacity >= 40_000;
  const establishedTown = clubStanding >= 48 || groundCapacity >= 24_000;
  const hotelFloors = (small: number, medium: number, landmark: number) => majorTown
    ? landmark + detail(16) % 3
    : establishedTown ? medium + detail(16) % 2 : small + detail(16) % 2;
  const material = (color: string, roughness = 0.86, metalness = 0.03) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const boxBatches = new Map<string, { color: string; roughness: number; parts: { x: number; y: number; z: number; w: number; h: number; d: number }[] }>();
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, color: string, roughness = 0.86) => {
    if (roughness >= .95 && h <= .35 && w > 4 && d > 4) roads.push({ x, z, width: w, depth: d });
    const key = color + ":" + roughness;
    const batch = boxBatches.get(key) ?? { color, roughness, parts: [] };
    batch.parts.push({ x, y, z, w, h, d });
    boxBatches.set(key, batch);
  };
  try {
  const beam = (from: THREE.Vector3, to: THREE.Vector3, thickness: number, color: string) => {
    const direction = new THREE.Vector3().subVectors(to, from);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(thickness * 0.58, thickness, direction.length(), 7), material(color, 0.48, 0.3));
    mesh.position.copy(from).add(to).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
    mesh.castShadow = true;
    scene.add(mesh);
  };
  const renderBlock = (x: number, z: number, width: number, depth: number, floors: number, wall: string, roof: string, style: "homes" | "terrace" | "apartments" | "shops" | "warehouse" = "homes") => {
    const floorHeight = style === "warehouse" ? 5.2 : style === "apartments" ? 3.65 : 3.25;
    const height = floors * floorHeight;
    box(width, height, depth, x, height / 2, z, wall);
    if (style === "homes" || style === "terrace") {
      // A pitched roof, eaves and solid facade give the residential blocks a
      // recognizable local-town silhouette instead of a flat stack of boxes.
      const roofShape = new THREE.Shape();
      roofShape.moveTo(-width / 2 - 1, 0);
      roofShape.lineTo(0, Math.max(2.2, width * 0.22));
      roofShape.lineTo(width / 2 + 1, 0);
      roofShape.lineTo(width / 2 + 1, -0.48);
      roofShape.lineTo(-width / 2 - 1, -0.48);
      roofShape.closePath();
      const roofMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(roofShape, { depth: depth + 1.8, bevelEnabled: true, bevelSegments: 1, steps: 1, bevelSize: 0.12, bevelThickness: 0.1 }), material(roof, 0.9, 0.02));
      roofMesh.position.set(x, height + 0.46, z - depth / 2 - 0.9);
      roofMesh.castShadow = true;
      roofMesh.receiveShadow = true;
      scene.add(roofMesh);
      // Eaves and visible brick lintels add depth when the camera is zoomed
      // out, without turning every house into the same colour block.
      box(width + 1.4, 0.26, depth + 1.2, x, height + 0.14, z, roof);
      if ((Math.round(x + z) & 1) === 0) {
        const chimneyX = x + width * 0.28;
        const chimneyZ = z - depth * 0.12;
        box(1.8, 2.6, 1.8, chimneyX, height + 2.05, chimneyZ, wall);
        box(2.2, 0.24, 2.2, chimneyX, height + 3.42, chimneyZ, "#73665b");
      }
    } else {
      box(width + 1.1, 0.68, depth + 1, x, height + 0.28, z, roof);
    }
    const window = style === "warehouse" ? "#566c70" : style === "apartments" ? "#8ba9a6" : "#6e8785";
    if (style === "warehouse") {
      box(width * 0.3, height * 0.55, 0.2, x, height * 0.34, z + depth / 2 + 0.13, "#4c5550");
      for (let bay = -1; bay <= 1; bay += 1) box(1.3, 1.2, 0.14, x + bay * width * 0.3, height * 0.78, z + depth / 2 + 0.16, window, 0.28);
    } else {
      const windows = style === "terrace" ? Math.max(4, Math.floor(width / 3.8)) : Math.max(2, Math.floor(width / 5.1));
      for (let floor = 0; floor < floors; floor += 1) for (let pane = 0; pane < windows; pane += 1) {
        // Keep the middle of the ground floor clear for the entrance; the old
        // layout placed a window directly over the front door on most homes.
        if ((style === "homes" || style === "shops") && floor === 0 && pane === Math.floor(windows / 2)) continue;
        const wx = x - width * 0.38 + pane * (width * 0.76 / Math.max(1, windows - 1));
        const wy = floor * floorHeight + floorHeight * 0.57;
        if (style === "terrace" && floor === 0 && pane % 3 === 1) {
          box(1.02, 2.28, 0.2, wx, 1.15, z + depth / 2 + 0.13, "#544438", 0.72);
          box(1.2, 0.16, 0.28, wx, 2.36, z + depth / 2 + 0.2, roof, 0.62);
          continue;
        }
        box(style === "shops" ? 1.65 : 1.25, style === "shops" ? 1.42 : 1.12, 0.16, wx, wy, z + depth / 2 + 0.1, window, 0.28);
        box(1.55, 0.14, 0.2, wx, wy - 0.66, z + depth / 2 + 0.18, "#c3b9a2", 0.62);
        if (style === "homes" || style === "terrace") {
          for (const side of [-1, 1] as const) {
            box(0.18, 1.28, 0.22, wx + side * 0.76, wy + 0.02, z + depth / 2 + 0.16, "#e0d1b9", 0.66);
          }
          box(1.3, 0.12, 0.24, wx, wy + 0.61, z + depth / 2 + 0.18, "#e0d1b9", 0.66);
        }
        if (style === "apartments" && floor > 0) {
          // Balconies break up the glass grid on town-centre blocks without
          // making every neighbourhood look like a new-build tower estate.
          box(1.9, 0.16, 0.82, wx, wy - 0.72, z + depth / 2 + 0.48, "#766b58", 0.58);
          box(1.86, 0.13, 0.13, wx, wy + 0.06, z + depth / 2 + 0.88, "#c0b89e", 0.48);
          for (const rail of [-1, 1] as const) box(0.12, 0.82, 0.12, wx + rail * 0.84, wy - 0.35, z + depth / 2 + 0.88, "#c0b89e", 0.48);
        }
      }
      if (style === "homes") for (let floor = 0; floor < floors; floor += 1) {
        const wy = floor * floorHeight + floorHeight * 0.57;
        for (const side of [-1, 1] as const) {
          box(0.16, 1.08, 1.16, x + side * (width / 2 + 0.1), wy, z, window, 0.28);
          box(0.2, 0.14, 1.38, x + side * (width / 2 + 0.17), wy - 0.64, z, "#c3b9a2", 0.62);
        }
      }
      if (style !== "terrace" && style !== "apartments") {
        box(2.05, 2.55, 0.34, x, 1.28, z + depth / 2 + 0.15, style === "homes" ? "#e3d5bc" : "#5a4c3e", 0.76);
        box(1.48, 2.18, 0.26, x, 1.13, z + depth / 2 + 0.34, style === "homes" ? "#4e4034" : "#564b3e", 0.64);
      }
      if (style === "terrace") {
        const doors = Math.max(2, Math.floor(width / 9.5));
        for (let door = 0; door < doors; door += 1) {
          const doorX = x - width * 0.38 + door * (width * 0.76 / Math.max(1, doors - 1));
          box(1.05, 2.3, 0.22, doorX, 1.15, z + depth / 2 + 0.15, "#514337", 0.72);
          box(1.22, 0.16, 0.32, doorX, 2.36, z + depth / 2 + 0.22, roof, 0.62);
        }
        box(width + 2.4, 0.45, 1.1, x, 0.23, z + depth / 2 + 0.9, "#7c806c", 0.92);
      }
      if (style === "apartments") {
        // A darker ground floor and canopy suggest shops below the flats.
        box(width + 0.3, 2.9, 0.28, x, 1.48, z + depth / 2 + 0.17, "#675b4d", 0.72);
        for (const entrance of [-1, 1]) box(1.45, 2.35, 0.18, x + entrance * width * 0.2, 1.18, z + depth / 2 + 0.38, "#36504b", 0.5);
        box(width * 0.68, 0.34, 2.4, x, 3.15, z + depth / 2 + 0.86, roof, 0.5);
      }
      if (style === "homes") {
        box(1.7, 0.18, 1.32, x, 2.62, z + depth / 2 + 0.72, roof, 0.72);
        for (const side of [-1, 1] as const) box(0.16, 1.3, 0.16, x + side * 0.74, 1.9, z + depth / 2 + 1.12, "#e2d1b4", 0.68);
        box(2.4, 0.24, 1.85, x, 0.16, z + depth / 2 + 1.05, "#aaa38f", 0.92);
        if (floors > 1) box(width + 0.7, 0.22, depth + 0.4, x, floorHeight, z, "#e0d1b9", 0.72);
        // A few homes have a short front garden, boundary wall and gate. These
        // small variations make the suburban rows feel lived in without
        // turning every property into a pile of repeated props.
        if (detail(Math.round(x * 0.7 + z * 0.31)) % 3 === 0) {
          const gardenWidth = width * 0.7;
          box(gardenWidth, 0.82, 0.56, x, 0.42, z + depth / 2 + 2.55, palette[detail(Math.round(x + z)) % palette.length], 0.96);
          box(gardenWidth * 0.78, 0.13, 2.6, x, 0.07, z + depth / 2 + 3.9, "#aaa38f", 0.96);
          box(1.1, 1.18, 0.2, x + gardenWidth * 0.36, 0.59, z + depth / 2 + 2.55, "#d0b884", 0.62);
        }
      }
      if (style === "shops") {
        box(width + 1.8, 0.52, 2.4, x, floorHeight * 0.84, z + depth / 2 + 0.7, club.colors[0], 0.48);
        box(width * 0.52, 1.05, 0.18, x, floorHeight * 0.62, z + depth / 2 + 0.96, club.colors[1], 0.48);
        const shopNames = ["THE MATCHDAY ARMS", "TOWN MARKET", "CLUB COLOURS", "RAILWAY TAVERN", "LOCAL BAKERY"];
        const shopName = shopNames[detail(Math.round(x * 0.23 + z * 0.41)) % shopNames.length];
        addDistrictSign(shopName, x, floorHeight * 0.84 + 0.08, z + depth / 2 + 1.94, Math.min(width * 0.82, 27), 1.8, "#182e32");
        for (const side of [-1, 1] as const) {
          box(0.24, 2.45, 0.22, x + side * width * 0.36, 1.22, z + depth / 2 + 0.2, "#d8c7a3", 0.68);
        }
      }
    }
    box(width + 1.8, 0.38, 0.7, x, 0.22, z + depth / 2 + 0.48, "#77796d");
  };
  const addDistrictSign = (text: string, x: number, y: number, z: number, width: number, height: number, background = "#17332e") => {
    const canvas = document.createElement("canvas");
    canvas.width = 768;
    canvas.height = 192;
    const context = canvas.getContext("2d");
    if (context) {
      context.fillStyle = background;
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.strokeStyle = club.colors[1];
      context.lineWidth = 10;
      context.strokeRect(7, 7, canvas.width - 14, canvas.height - 14);
      context.fillStyle = "#fff5d9";
      context.font = `700 ${Math.max(32, Math.min(62, 780 / Math.max(10, text.length * 0.58)))}px Arial, sans-serif`;
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(text.toUpperCase(), canvas.width / 2, canvas.height / 2, canvas.width - 40);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide, toneMapped: false }));
    sign.position.set(x, y, z);
    scene.add(sign);
  };
  const renderLandmark = (x: number, z: number, width: number, depth: number, floors: number, title: string, glassFront = false) => {
    const floorHeight = 4.1;
    const height = floors * floorHeight;
    const shell = glassFront ? (detail(floors + 5) % 2 ? "#496a70" : "#577873") : palette[detail(floors + 8) % palette.length];
    const trim = glassFront ? "#c5d0bc" : "#e1c99f";
    const glazing = glassFront ? "#8fb4b0" : "#718f8b";
    box(width + 3.5, 1.15, depth + 3, x, 0.56, z, glassFront ? "#738d82" : "#78614b", 0.78);
    box(width, height, depth, x, height / 2 + 0.9, z, shell, 0.74);
    for (let floor = 0; floor < floors; floor += 1) {
      const windowY = 1.3 + floor * floorHeight + 1.85;
      const panes = Math.max(3, Math.floor(width / 5));
      for (let pane = 0; pane < panes; pane += 1) {
        const windowX = x - width * 0.4 + pane * (width * 0.8 / Math.max(1, panes - 1));
        const litWindow = (floor * panes + pane + detail(floor + pane + 3)) % 7 === 0;
        box(width / (panes + 1) * 0.64, 2.25, 0.2, windowX, windowY, z + depth / 2 + 0.13, litWindow ? "#d7bd78" : glazing, 0.28);
        if (!glassFront) box(width / (panes + 1) * 0.8, 0.22, 1.55, windowX, windowY - 1.18, z + depth / 2 + 0.72, trim, 0.5);
      }
      box(width + 0.9, 0.28, depth + 0.55, x, 1.25 + floor * floorHeight, z, floor % 2 ? trim : "#6c5948", 0.74);
    }
    box(width + 2, 1.35, depth + 1.8, x, height + 1.65, z, glassFront ? "#405c5c" : "#54473b", 0.78);
    box(width * 0.42, 1.1, 3.8, x, 4, z + depth / 2 + 1.35, "#354f48", 0.46);
    for (const column of [-1, 1] as const) {
      box(0.52, 3.4, 0.52, x + column * width * 0.25, 2.1, z + depth / 2 + 2.2, trim, 0.54);
      box(0.86, 0.22, 0.86, x + column * width * 0.25, 0.4, z + depth / 2 + 2.2, trim, 0.7);
    }
    addDistrictSign(title, x, 4, z + depth / 2 + 3.32, Math.min(width * 0.9, 29), 2.7, "#15312e");
    // A lit roofline sign gives hotels and civic landmarks a recognizable
    // silhouette at stadium-camera distance without turning every facade into
    // club-coloured glass.
    addDistrictSign(title, x, height + 2.4, z + depth / 2 + 1.25, Math.min(width * 0.92, 34), 2.3, "#142a30");
    if (floors >= 10) {
      const crown = floors >= 14 ? 7.5 : 4.5;
      // A stepped crown and narrow mast make the city hotel read as a real
      // skyline landmark from the aerial camera, instead of a tall shoebox.
      box(width * 0.78, floorHeight * 1.05, depth * 0.82, x, height - floorHeight * 0.18, z, shell, 0.7);
      box(width * 0.59, floorHeight * 0.9, depth * 0.63, x, height + floorHeight * 0.78, z, glassFront ? "#627e7d" : trim, 0.52);
      box(width * 0.66, 0.72, depth * 0.68, x, height + floorHeight * 1.24, z, club.colors[0], 0.42);
      box(0.46, crown, 0.46, x, height + floorHeight * 1.24 + 0.36 + crown / 2, z, "#b9a878", 0.38);
      box(2.4, 0.34, 0.32, x, height + floorHeight * 1.24 + crown * 0.7, z + depth * 0.27, club.colors[1], 0.34);
      for (const fin of [-1, 1] as const) box(0.52, height * 0.72, 0.4, x + fin * (width * 0.44), height * 0.51, z + depth / 2 + 0.3, trim, 0.46);
    }
    const lightColor = club.colors[1];
    for (const side of [-1, 1]) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.28), new THREE.MeshStandardMaterial({ color: lightColor, emissive: lightColor, emissiveIntensity: 0.22, roughness: 0.36 }));
      lamp.position.set(x + side * (width * 0.38), 3.2, z + depth / 2 + 1.02);
      scene.add(lamp);
    }
  };
  // Plan buildings first, then place them after every district road is known.
  // Landmark priority preserves the local skyline when two lots overlap.
  const createBlock = (x: number, z: number, width: number, depth: number, floors: number, wall: string, roof: string, style: "homes" | "terrace" | "apartments" | "shops" | "warehouse" = "homes", sign?: string) => {
    pendingBuildings.push({ landmark: false, footprint: { x, z, width: width + 4, depth: depth + 8 },
      render: () => {
        renderBlock(x, z, width, depth, floors, wall, roof, style);
        if (sign) addDistrictSign(sign, x, 4.1, z + depth / 2 + 1.1, Math.min(width * .8, 28), 2.3, "#203b36");
      } });
  };
  const createLandmark = (x: number, z: number, width: number, depth: number, floors: number, title: string, glassFront = false) => {
    pendingBuildings.push({ landmark: true, footprint: { x, z, width: width + 4, depth: depth + 8 },
      render: () => renderLandmark(x, z, width, depth, floors, title, glassFront) });
  };
  const north = -(siteInnerZ + 105);
  const east = siteInnerX + 112;
  const west = -(siteInnerX + 112);

  // Give every ground a legible route into the surrounding district. The
  // previous site dressing was mostly a perimeter loop, so the stadium could
  // read as an isolated model even when its setting was a town or rail quarter.
  // Keep this public road network outside the stadium footprint and scale it
  // with the saved ground, so it remains usable for both small and large clubs.
  const street = (width: number, depth: number, x: number, z: number, color = "#424945") => {
    roads.push({ x, z, width, depth });
    box(width, 0.18, depth, x, -0.055, z, color, 0.98);
  };
  const pavement = (width: number, depth: number, x: number, z: number) => {
    box(width, 0.16, depth, x, -0.04, z, "#9b9c8d", 0.97);
  };
  const avenueZ = north + 14;
  const avenueWidth = siteInnerX * 2 + 190;
  street(avenueWidth, 10, 0, avenueZ);
  pavement(avenueWidth, 2.8, 0, avenueZ - 6.4);
  pavement(avenueWidth, 2.8, 0, avenueZ + 6.4);

  // A broken centre line and marked crossings make the avenue read as a road,
  // while the two short approach streets visibly lead back towards the ground.
  const dashCount = Math.max(8, Math.floor(avenueWidth / 18));
  for (let dash = 0; dash < dashCount; dash += 1) {
    const x = -avenueWidth / 2 + 9 + dash * (avenueWidth - 18) / Math.max(1, dashCount - 1);
    box(7, 0.025, 0.22, x, 0.05, avenueZ, "#d9d4bd", 0.9);
  }
  const approachX = siteInnerX + 57;
  for (const side of [-1, 1] as const) {
    const x = side * approachX;
    const approachStart = avenueZ + 5;
    const approachEnd = -(siteInnerZ + 43);
    const length = Math.abs(approachEnd - approachStart);
    street(9, length, x, (approachStart + approachEnd) / 2);
    for (let stripe = -4; stripe <= 4; stripe += 1) {
      box(0.52, 0.028, 5.4, x + stripe * 0.82, 0.055, avenueZ, "#e6e2d0", 0.84);
    }
  }

  // A second street on each side and a southern connector make this feel like
  // a stadium embedded in a town, rather than a ground sitting on a blank mat.
  const sideRoadX = siteInnerX + 91;
  const southRoadZ = siteInnerZ + 88;
  const sideRoadLength = southRoadZ - (avenueZ - 4);
  for (const side of [-1, 1] as const) {
    street(8.5, sideRoadLength, side * sideRoadX, (southRoadZ + avenueZ - 4) / 2, "#4a4c46");
    pavement(2.6, sideRoadLength, side * (sideRoadX + 5.5), (southRoadZ + avenueZ - 4) / 2);
    const marks = Math.max(5, Math.floor(sideRoadLength / 24));
    for (let mark = 0; mark < marks; mark += 1) {
      const z = avenueZ + 5 + mark * (sideRoadLength - 12) / Math.max(1, marks - 1);
      box(0.2, 0.028, 6, side * sideRoadX, 0.055, z, "#d4cfbc", 0.9);
    }
  }
  street(avenueWidth + 36, 9.5, 0, southRoadZ, "#484a44");
  pavement(avenueWidth + 36, 2.8, 0, southRoadZ + 6.2);
  for (let mark = 0; mark < dashCount; mark += 1) {
    const x = -avenueWidth / 2 + 9 + mark * (avenueWidth - 18) / Math.max(1, dashCount - 1);
    box(6, 0.028, 0.2, x, 0.055, southRoadZ, "#d4cfbc", 0.9);
  }

  const addResidentialDistrict = () => {
    const houseColors = ["#b56d50", "#d0b384", "#8c6b55", "#a67f61", "#7a8b72", "#c09a70"];
    const compactTown = ["Dense terraces", "Railway quarter", "Industrial fringe", "Market streets"].includes(setting);
    const greenSetting = ["Parkland", "Hillside green"].includes(setting);
    const housesOn = (side: "north" | "south" | "east" | "west", count: number, row = 0) => {
      for (let index = 0; index < count; index += 1) {
        let x = 0;
        let z = 0;
        if (side === "north" || side === "south") {
          x = -siteInnerX * 0.82 + index * (siteInnerX * 1.64 / Math.max(1, count - 1));
          z = side === "north" ? north - 34 - row * 50 : southRoadZ + 34 + row * 50;
        } else {
          x = side === "east" ? east + 38 + row * 38 : west - 38 - row * 38;
          z = -siteInnerZ * 0.82 + index * (siteInnerZ * 1.64 / Math.max(1, count - 1));
        }
        // Offset houses between rows so the neighbourhood reads as blocks,
        // with space for access streets, rather than one long repeated wall.
        if ((side === "north" || side === "south") && row === 1) x += index % 2 ? 8 : -8;
        if ((side === "east" || side === "west") && row === 1) z += index % 2 ? 8 : -8;
        const houseWidth = 15.5 + detail(index + side.length + row * 3) * 0.42;
        const houseDepth = 13 + detail(index + 4 + row) * 0.34;
        const style = compactTown
          ? row > 0 && establishedTown && detail(index + row * 7 + side.length) % 4 === 0 ? "apartments" : "terrace"
          : "homes";
        const floors = style === "apartments"
          ? majorTown ? 5 + detail(index + row + side.length) % 2 : 3 + detail(index + row + side.length) % 2
          : 1 + ((index + detail(index + 5 + row)) % 2);
        createBlock(x, z, houseWidth, houseDepth, floors, houseColors[(index + detail(index + 2 + row)) % houseColors.length], roofPalette[(index + detail(index + 3 + row)) % roofPalette.length], style);
        if (index % 2 === 0) addTree(x + houseWidth * 0.72, z + houseDepth * 0.55, 0.62 + (index % 3) * 0.06);
      }
    };
    const parklandVillage = setting === "Parkland" && detail(27) % 3 === 0;
    const mainCount = greenSetting ? parklandVillage ? 9 : 6 : 8;
    housesOn("north", mainCount);
    housesOn("south", greenSetting ? parklandVillage ? 8 : 5 : 7);
    housesOn("east", greenSetting ? parklandVillage ? 4 : 3 : compactTown ? 5 : 4);
    housesOn("west", greenSetting ? parklandVillage ? 4 : 3 : compactTown ? 5 : 4);
    if (greenSetting) {
      // Parkland still has a village edge; some sites sit beside a larger
      // residential pocket, while hillside grounds keep a lighter footprint.
      housesOn("north", parklandVillage ? 7 : 4, 1);
      housesOn("south", parklandVillage ? 6 : 4, 1);
      housesOn("east", parklandVillage ? 4 : 2, 1);
      housesOn("west", parklandVillage ? 4 : 2, 1);
    } else {
      housesOn("north", compactTown ? 7 : 6, 1);
      housesOn("south", compactTown ? 6 : 5, 1);
      housesOn("east", compactTown ? 4 : 2, 1);
      housesOn("west", compactTown ? 4 : 2, 1);
    }
  };
  addResidentialDistrict();

  // Bring a second, closer line of the local neighbourhood around the bowl.
  // The first district rows sit beyond the campus avenue and disappear in a
  // standard stadium view; this frontage makes the ground feel part of its
  // town. Vacant development plots sit well beyond these existing buildings.
  {
    const compactTown = ["Dense terraces", "Railway quarter", "Industrial fringe", "Market streets"].includes(setting);
    const greenSetting = ["Parkland", "Hillside green"].includes(setting);
    const frontageDistance = 68;
    const makeFrontage = (side: "north" | "south" | "east" | "west", count: number) => {
      for (let index = 0; index < count; index += 1) {
        const along = count === 1 ? 0 : -0.84 + index * 1.68 / (count - 1);
        const stagger = (detail(index + side.length + 50) % 5) * 2.1;
        const x = side === "east" ? siteInnerX + frontageDistance : side === "west" ? -siteInnerX - frontageDistance : along * siteInnerX + (index % 2 ? stagger : -stagger);
        const z = side === "north" ? -siteInnerZ - frontageDistance : side === "south" ? siteInnerZ + frontageDistance : along * siteInnerZ + (index % 2 ? stagger : -stagger);
        const style = setting === "Dense terraces" ? "terrace"
          : setting === "Market streets" ? index % 3 === 0 ? "shops" : "apartments"
          : setting === "Railway quarter" ? index % 4 === 0 ? "apartments" : "terrace"
          : setting === "Industrial fringe" && index % 5 === 0 ? "warehouse"
          : "homes";
        const width = style === "warehouse" ? 25 + detail(index + 4) * 1.4 : 13.5 + detail(index + side.length + 52) * (compactTown ? 0.5 : 0.82);
        const depth = style === "warehouse" ? 19 : 12.5 + detail(index + side.length + 54) * 0.55;
        const floors = style === "warehouse" ? 1
          : style === "apartments" ? (majorTown ? 4 : 3) + detail(index + 57) % 2
          : style === "shops" ? 2 + detail(index + 59) % 2
          : style === "terrace" ? 2 + detail(index + 61) % 2
          : 1 + detail(index + 63) % 2;
        const wall = palette[(index + side.length + detail(index + 65)) % palette.length];
        const roof = roofPalette[(index + side.length + detail(index + 67)) % roofPalette.length];
        const villageSquare = (greenSetting || setting === "Suburban campus") && side === "south" && index === Math.floor(count / 2);
        const marketSquare = setting === "Market streets" && side === "north" && index === Math.floor(count / 2);
        if (villageSquare || marketSquare) {
          // Replace this frontage lot with a public square, keeping roads and parcels clear.
          const plazaWidth = Math.min(24, Math.max(13, siteInnerX * 1.68 / Math.max(1, count - 1) * 0.8));
          box(plazaWidth, 0.22, 15, x, 0.02, z, "#a49e88", 0.96);
          box(plazaWidth * 0.88, 0.04, 0.35, x, 0.16, z - 6, "#d3c4a0");
          for (const edge of [-1, 1]) {
            const bx = x + edge * plazaWidth * 0.32;
            box(2.5, 0.18, 0.75, bx, 0.88, z + 4.4, "#73573e");
            for (const leg of [-1, 1]) box(0.18, 0.75, 0.56, bx + leg * 0.9, 0.42, z + 4.4, "#4e5e54");
            box(0.9, 0.7, 0.9, bx, 0.35, z - 4.7, "#6d6552");
            addTree(bx, z - 4.7, 0.68);
          }
          if (marketSquare) for (let stall = -1; stall <= 1; stall++) {
            const sx = x + stall * plazaWidth * 0.25;
            box(2.6, 1.1, 1.3, sx, 0.65, z, "#79583e");
            for (const post of [-1, 1]) box(0.13, 2.65, 0.13, sx + post * 1.15, 1.4, z, "#6b6554");
            box(3.1, 0.22, 2.3, sx, 2.76, z, stall % 2 ? "#b56b48" : "#cbb37a");
          }
          addDistrictSign(club.city + (marketSquare ? " Market" : " Village Green"), x, 1.55, z + 7.6, Math.min(10, plazaWidth * 0.7), 0.9);
        } else {
          const localShop = (greenSetting || setting === "Suburban campus") && side === "south" && index === 1;
          createBlock(x, z, width, depth, floors, wall, roof, localShop ? "shops" : style);
        }
        if (index % (greenSetting ? 2 : 3) === 0) addTree(x + (side === "east" ? 1 : -1) * (width * 0.72), z + depth * 0.58, greenSetting ? 0.72 : 0.58);
      }
    };

    const endCount = compactTown ? 9 : greenSetting ? 4 : 6;
    const sideCount = compactTown ? 6 : greenSetting ? 2 : 4;
    makeFrontage("north", endCount);
    makeFrontage("south", endCount - (greenSetting ? 1 : 0));
    makeFrontage("east", sideCount);
    makeFrontage("west", sideCount);

    // Short local streets with pavements, centre markings and crossings frame
    // the homes rather than leaving them on a featureless green plane.
    const northSouthX = siteInnerX + 86;
    const eastWestZ = siteInnerZ + 86;
    const northSouthLength = siteInnerZ * 1.9;
    const eastWestLength = siteInnerX * 1.9;
    for (const side of [-1, 1] as const) {
      street(8, northSouthLength, side * northSouthX, 0, greenSetting ? "#575850" : "#414640");
      pavement(2.2, northSouthLength, side * (northSouthX + 5.1), 0);
      street(eastWestLength, 8, 0, side * eastWestZ, greenSetting ? "#575850" : "#414640");
      pavement(eastWestLength, 2.2, 0, side * (eastWestZ + 5.1));
      const crossingCount = Math.max(3, Math.floor(siteInnerZ / 28));
      for (let crossing = 0; crossing < crossingCount; crossing += 1) {
        const z = -siteInnerZ * 0.82 + crossing * (siteInnerZ * 1.64 / Math.max(1, crossingCount - 1));
        const x = -siteInnerX * 0.82 + crossing * (siteInnerX * 1.64 / Math.max(1, crossingCount - 1));
        box(5.2, 0.035, 0.24, side * northSouthX, 0.06, z, "#dedccf", 0.86);
        box(0.24, 0.035, 5.2, x, 0.06, side * eastWestZ, "#dedccf", 0.86);
      }
    }
  }

  // A second set of neighbourhood streets ties the rows of homes into the
  // perimeter roads. The town grid stays beyond the stadium footprint and
  // respects parcels already acquired by the club.
  {
    const greenSetting = ["Parkland", "Hillside green"].includes(setting);
    const backNorthZ = north - 60;
    const backSouthZ = southRoadZ + 60;
    const localRoad = greenSetting ? "#5c5a50" : "#4b4d47";
    const localRoadWidth = greenSetting ? 6.5 : 8;
    street(avenueWidth + 28, localRoadWidth, 0, backNorthZ, localRoad);
    street(avenueWidth + 28, localRoadWidth, 0, backSouthZ, localRoad);
    pavement(avenueWidth + 28, greenSetting ? 1.5 : 2, 0, backNorthZ - 5.2);
    pavement(avenueWidth + 28, greenSetting ? 1.5 : 2, 0, backSouthZ + 5.2);
    const sideStreetX = siteInnerX + 220;
    const streetLength = backSouthZ - backNorthZ;
    for (const side of [-1, 1] as const) {
      street(localRoadWidth, streetLength, side * sideStreetX, (backNorthZ + backSouthZ) / 2, localRoad);
      pavement(greenSetting ? 1.5 : 2, streetLength, side * (sideStreetX + 5), (backNorthZ + backSouthZ) / 2);
      for (let marking = 0; marking < (greenSetting ? 3 : 6); marking += 1) {
        const markingCount = greenSetting ? 3 : 6;
        const z = backNorthZ + 8 + marking * ((streetLength - 16) / (markingCount - 1));
        box(0.18, 0.028, 5.4, side * sideStreetX, 0.055, z, "#d7d1bb", 0.9);
      }
    }
    // Trees and occasional road lamps give the residential lanes a human
    // scale, and make the newly added streets visible from the aerial view.
    const vergeTrees = greenSetting ? 9 : 7;
    for (let tree = 0; tree < vergeTrees; tree += 1) {
      const x = -avenueWidth * 0.42 + tree * (avenueWidth * 0.84 / Math.max(1, vergeTrees - 1));
      addTree(x, backNorthZ + 9, greenSetting ? 0.9 : 0.82);
      addTree(-x, backSouthZ - 9, greenSetting ? 0.9 : 0.82);
    }
  }

  // Simple pole-and-arm streetlights provide scale cues without overpowering
  // the club's own floodlights or stadium silhouette.
  const lampCount = Math.max(4, Math.min(10, Math.floor(avenueWidth / 72)));
  for (let lamp = 0; lamp < lampCount; lamp += 1) {
    const x = -avenueWidth / 2 + 18 + lamp * (avenueWidth - 36) / Math.max(1, lampCount - 1);
    const z = avenueZ - 9.5;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 7.4, 7), material("#59645e", 0.5, 0.32));
    pole.position.set(x, 3.65, z);
    pole.castShadow = true;
    scene.add(pole);
    beam(new THREE.Vector3(x, 7.1, z), new THREE.Vector3(x + 1.25, 7.1, z), 0.16, "#68736b");
    box(0.62, 0.18, 0.3, x + 1.3, 7.02, z, "#d6d0b4", 0.42);
  }

  // A local matchday bus stop and a small, club-specific amount of traffic
  // give the approach road a lived-in scale without filling the whole site
  // with props. The stop is placed on the pavement, clear of the stadium.
  const busStopX = (detail(24) % 2 ? 1 : -1) * avenueWidth * 0.31;
  const busStopZ = avenueZ + 8.4;
  for (const post of [-1, 1] as const) {
    box(0.3, 2.55, 0.3, busStopX + post * 3.3, 1.28, busStopZ, "#58665f", 0.46);
    box(0.5, 0.18, 0.48, busStopX + post * 3.3, 2.56, busStopZ, "#d2c49f", 0.5);
  }
  box(7.2, 0.24, 2.6, busStopX, 2.56, busStopZ, club.colors[0], 0.42);
  box(6.6, 1.25, 0.18, busStopX, 1.45, busStopZ - 1.05, "#66817b", 0.34);
  box(4.4, 0.24, 0.72, busStopX, 0.88, busStopZ + 1.4, "#674e39", 0.76);
  box(0.22, 1.35, 0.22, busStopX - 1.65, 0.72, busStopZ + 1.42, "#4b5149", 0.62);
  box(0.22, 1.35, 0.22, busStopX + 1.65, 0.72, busStopZ + 1.42, "#4b5149", 0.62);
  addDistrictSign(`${club.city} · Matchday Bus`, busStopX, 1.8, busStopZ - 1.18, 5.7, 0.92, "#173b39");
  const vehiclePaints = ["#e9e3d2", "#b75b49", "#527989", "#bfaa63", "#34434a", "#69845f", "#8b5b83"];
  const addRoadCar = (x: number, z: number, carIndex: number) => {
    const vehicle = new THREE.Group();
    vehicle.position.set(x, 0.48, z);
    vehicle.rotation.y = carIndex % 2 ? Math.PI / 2 : -Math.PI / 2;
    const paint = vehiclePaints[(carIndex + detail(carIndex + 20)) % vehiclePaints.length];
    const part = (width: number, height: number, depth: number, y: number, localZ: number, color: string, roughness = 0.62) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material(color, roughness, color === "#9bb9b7" ? 0.16 : 0.02));
      mesh.position.set(0, y, localZ);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      vehicle.add(mesh);
    };
    part(2.1, 0.76, 4.8, 0.62, 0, paint);
    part(1.72, 0.74, 2.25, 1.28, -0.08, paint, 0.46);
    part(1.58, 0.48, 1.6, 1.3, -0.1, "#9bb9b7", 0.28);
    for (const axle of [-1, 1] as const) for (const side of [-1, 1] as const) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.28, 10), material("#202727", 0.92));
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(side * 1.08, 0.43, axle * 1.52);
      vehicle.add(wheel);
    }
    for (const side of [-1, 1] as const) {
      const headlight = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.12), material("#f5e2aa", 0.32));
      headlight.position.set(side * 0.68, 0.82, -2.42);
      vehicle.add(headlight);
      const tailLight = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.12), material("#b85f4c", 0.36));
      tailLight.position.set(side * 0.68, 0.82, 2.42);
      vehicle.add(tailLight);
    }
    scene.add(vehicle);
  };
  function addStreetLife() {
    const urban = ["Dense terraces", "Railway quarter", "Market streets", "Industrial fringe"].includes(setting);
    const waterfront = ["Waterside quay", "Harbour edge", "Riverside mills"].includes(setting);
    const lively = majorTown || urban || waterfront;
    const count = lively ? 24 + detail(83) : 8 + detail(83) % 5;
    // Batch small repeated props into a handful of draw calls.
    const batches = new Map<string, { x: number; y: number; z: number; w: number; h: number; d: number; angle: number }[]>();
    const prop = (color: string, x: number, y: number, z: number, w: number, h: number, d: number, angle = 0) => {
      const list = batches.get(color) ?? [];
      list.push({ x, y, z, w, h, d, angle });
      batches.set(color, list);
    };
    const coats = ["#405b70", "#914b43", "#d2af69", "#596e53", "#6f5b75", "#41484b"];
    for (let person = 0; person < count; person++) {
      const x = -avenueWidth * 0.43 + (person + 0.5) * avenueWidth * 0.86 / count;
      const z = avenueZ + (person % 2 ? 6.4 : -6.4) + (detail(person + 85) % 3 - 1) * 0.45;
      if (z < avenueZ && Array.from({ length: setting === "Market streets" ? 6 : lively ? 3 : 1 }, (_, k) => -avenueWidth * 0.36 + k * avenueWidth * 0.72 / Math.max(1, (setting === "Market streets" ? 6 : lively ? 3 : 1) - 1)).some(kx => Math.abs(x - kx) < 3)) continue;
      if (Math.abs(x - busStopX) < 6 && z > avenueZ) continue;
      const angle = person % 2 ? Math.PI / 2 : -Math.PI / 2;
      prop(coats[(person + detail(90)) % coats.length], x, 1.14, z, 0.43, 0.68, 0.26, angle);
      prop("#bd9579", x, 1.65, z, 0.26, 0.29, 0.26, angle);
      prop("#323c42", x - 0.12, 0.48, z, 0.17, 0.66, 0.19, angle);
      prop("#323c42", x + 0.12, 0.48, z, 0.17, 0.66, 0.19, angle);
    }
    // Kiosks sit on the pavement, with a clear gap at the bus shelter.
    const kioskCount = setting === "Market streets" ? 6 : lively ? 3 : 1;
    for (let kiosk = 0; kiosk < kioskCount; kiosk++) {
      const x = -avenueWidth * 0.36 + kiosk * avenueWidth * 0.72 / Math.max(1, kioskCount - 1);
      const z = avenueZ - 6.4;
      const accent = [club.colors[0], "#b76c46", "#557e72"][kiosk % 3];
      prop("#72543d", x, 0.72, z, 3.4, 1.32, 1.45);
      prop("#c7b28a", x, 1.4, z, 3.7, 0.18, 1.65);
      for (const edge of [-1, 1]) prop("#69766b", x + edge * 1.65, 1.5, z - 0.62, 0.12, 2.9, 0.12);
      prop(accent, x, 2.95, z, 4.1, 0.23, 2.15);
      for (let stripe = 0; stripe < 4; stripe++) prop("#ddd1ad", x - 1.5 + stripe, 3.08, z, 0.28, 0.04, 2.12);
    }
    for (let bench = 0; bench < (lively ? 6 : 4); bench++) {
      const x = -avenueWidth * 0.4 + bench * avenueWidth * 0.8 / (lively ? 5 : 3);
      const z = avenueZ + 8.5;
      if (Math.abs(x - busStopX) < 9) continue;
      prop("#785e45", x, 0.73, z, 2.1, 0.16, 0.55);
      prop("#53615a", x - 0.7, 0.38, z, 0.15, 0.65, 0.46);
      prop("#53615a", x + 0.7, 0.38, z, 0.15, 0.65, 0.46);
      prop("#59675b", x + 2.2, 0.55, z, 0.48, 1.05, 0.48);
    }
    // Grounded street furniture is batched with the district's other geometry.
  // A different frontage and palette are selected for each ground.
  const plazaX = (seed % 2 ? 1 : -1) * siteInnerX * .38;
  const plazaZ = siteInnerZ + 16;
  const shopfront = setting === "Market streets" || setting === "Dense terraces" || setting === "Railway quarter";
  for (let bay = 0; bay < 6; bay++) {
    const x = plazaX - 12 + bay * 4.8;
    box(.32, .08, .32, x, .04, plazaZ + 4, "#555e58");
    box(.12, .9, .12, x, .45, plazaZ + 4, "#49554e");
    box(.16, .12, .16, x, .83, plazaZ + 4, "#d0bd88");
    if (shopfront) {
      box(3.2, .08, 1.7, x, .08, plazaZ - 4, "#a49b87");
      for (let stripe = 0; stripe < 5; stripe++)
        box(.42, .025, 1.7, x - .96 + stripe * .48, .135, plazaZ - 4, stripe % 2 ? "#c8b99c" : club.colors[0]);
    }
  }
  // Planted beds and cycle stands make the pedestrian approach readable.
  for (let i = 0; i < 4; i++) {
    const x = -siteInnerX * .55 + i * siteInnerX * .36;
    const z = southRoadZ - 7;
    box(3.4, .32, 1.8, x, .16, z, "#8d826e");
    box(3.1, .12, 1.5, x, .34, z, "#607d51");
    for (let rail = 0; rail < 3; rail++) {
      const rx = x - 1 + rail;
      box(.08, .7, .08, rx, .35, z + 2.4, "#78847d");
      box(.08, .7, .08, rx, .35, z + 3.2, "#78847d");
      box(.08, .08, .88, rx, .7, z + 2.8, "#78847d");
    }
  }
  const geometry = new THREE.BoxGeometry(1, 1, 1);
    for (const [color, parts] of batches) {
      const mesh = new THREE.InstancedMesh(geometry, material(color), parts.length);
      const transform = new THREE.Object3D();
      parts.forEach((part, index) => {
        transform.position.set(part.x, part.y, part.z);
        transform.rotation.y = part.angle;
        transform.scale.set(part.w, part.h, part.d);
        transform.updateMatrix();
        mesh.setMatrixAt(index, transform.matrix);
      });
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene.add(mesh);
    }
  }

  const trafficCount = (majorTown || setting === "Market streets" ? 5 : 2) + detail(25) % 3;
  for (let car = 0; car < trafficCount; car += 1) {
    const lane = car % 2 ? -2.6 : 2.6;
    const x = -avenueWidth * 0.3 + car * (avenueWidth * 0.6 / Math.max(1, trafficCount - 1));
    if (Math.abs(x - busStopX) > 18) addRoadCar(x, avenueZ + lane, car);
  }

  addStreetLife();

  if (setting === "Dense terraces") {
    const count = 11 + detail(18) % 3;
    for (let index = 0; index < count; index += 1) {
      const x = -siteInnerX * 0.9 + index * (siteInnerX * 1.8 / (count - 1));
      createBlock(x, north, 12 + detail(index) * 0.36, 12, 2 + (index + detail(2)) % 2, palette[(index + detail(3)) % palette.length], roofPalette[(index + detail(4)) % roofPalette.length], "terrace");
    }
    for (let index = 0; index < 4; index += 1) createBlock(east, -siteInnerZ * 0.62 + index * 31, 18, 20, 3 + index % 2, palette[(index + 2 + detail(18)) % palette.length], roofPalette[(index + 2) % roofPalette.length], index % 2 ? "apartments" : "terrace");
    for (let index = 0; index < 8; index += 1) {
      const x = -siteInnerX * 0.82 + index * (siteInnerX * 1.64 / 7);
      createBlock(x, southRoadZ + 12, 14 + detail(index + 19) * 0.3, 12, 2 + detail(index + 20) % 2, palette[(index + detail(19)) % palette.length], roofPalette[(index + detail(20)) % roofPalette.length], "terrace");
    }
    for (let index = 0; index < 5; index += 1) createBlock(west, -siteInnerZ * 0.58 + index * 27, 14, 16, 2 + index % 2, palette[(index + detail(21)) % palette.length], roofPalette[(index + 3) % roofPalette.length], "terrace");
    if (majorTown) createLandmark(siteInnerX * 0.48, north - 82, 29, 23, hotelFloors(9, 12, 17), `${club.city} Central Hotel`, true);
    box(siteInnerX * 2.1, 0.16, 7.5, 0, -0.1, north + 14, "#434844", 0.96);
    return;
  }

  if (setting === "Railway quarter") {
    const trackX = east;
    const trackLength = siteInnerZ * 2 + 180;
    // Reserve rails, platform and footbridge, including their maintenance margins.
    reserved.push({ x: trackX - 4, z: 0, width: 23, depth: trackLength });
    reserved.push({ x: trackX - 5, z: -siteInnerZ - 45 + 53, width: 36, depth: 7 });
    const sleeperStart = -trackLength / 2 + 8;
    box(9, 0.34, trackLength, trackX, 0.12, 0, "#4c514c", 0.98);
    for (const offset of [-1.45, 1.45]) box(0.28, 0.24, trackLength, trackX + offset, 0.32, 0, "#6e7772", 0.48);
    for (let sleeper = 0; sleeper < Math.floor(trackLength / 4.5); sleeper += 1) box(4.8, 0.19, 0.34, trackX, 0.2, sleeperStart + sleeper * 4.5, "#54473c", 0.96);
    box(12, 0.55, trackLength * 0.68, trackX - 8, 0.28, 0, "#b1ab99", 0.88);
    const stationZ = -siteInnerZ - 45;
    createBlock(trackX - 40, stationZ, 35, 17, 1, "#a37e5c", "#4c4d46", "shops", `${club.city} Station`);
    // Give the rail quarter a recognizable platform and covered waiting area;
    // the train line used to be little more than two rails and carriages.
    const platformZ = stationZ + 25;
    box(10, 0.55, 58, trackX - 8, 0.22, platformZ, "#b8ae94", 0.88);
    box(0.42, 0.08, 54, trackX - 3.5, 0.54, platformZ, "#e8d68e", 0.58);
    box(12, 0.62, 34, trackX - 8, 5.2, platformZ, "#536963", 0.48);
    for (let post = -3; post <= 3; post += 1) box(0.34, 5.15, 0.34, trackX - 11.2, 2.55, platformZ + post * 5.1, "#89958c", 0.52);
    addDistrictSign(`${club.city} · Matchday service`, trackX - 5, 7.1, platformZ + 17.4, 21, 2.2, "#17342c");
    // Elevated footbridge, route board and lamps make this read as a station
    // people can actually walk through, rather than a train placed by the pitch.
    box(34, 0.9, 4.5, trackX - 5, 8.5, stationZ + 53, "#756b59", 0.62);
    box(33, 0.28, 5.2, trackX - 5, 9.08, stationZ + 53, "#c2b392", 0.52);
    for (const support of [-1, 1]) {
      box(0.7, 8.1, 0.8, trackX - 5 + support * 14, 4.45, stationZ + 53, "#5c665f", 0.58);
      for (let rail = 0; rail < 4; rail += 1) box(0.26, 1.3, 0.22, trackX - 5 + support * (5 + rail * 2), 7.1, stationZ + 53, "#cfbd8e", 0.52);
    }
    addDistrictSign("Town centre · matchday trains", trackX - 5, 11.1, stationZ + 55.8, 24, 2.1, "#203b36");
    for (const lampX of [-1, 1]) {
      box(0.22, 4.6, 0.22, trackX - 5 + lampX * 22, 2.3, platformZ + 23, "#657169", 0.44);
      box(1.6, 0.32, 0.75, trackX - 5 + lampX * 22, 4.5, platformZ + 23, "#e2c774", 0.36);
    }
    for (const bench of [-1, 1]) {
      box(4.3, 0.22, 0.58, trackX - 4.5, 1.18, platformZ + bench * 12, "#674d39", 0.82);
      box(0.24, 0.96, 0.24, trackX - 6.3, 0.72, platformZ + bench * 12, "#4c544d", 0.58);
      box(0.24, 0.96, 0.24, trackX - 2.7, 0.72, platformZ + bench * 12, "#4c544d", 0.58);
    }
    for (let carriage = 0; carriage < 4; carriage += 1) {
      const z = -siteInnerZ + 5 + carriage * 12;
      box(4.3, 3.2, 11.3, trackX + 2.1, 2.05, z, carriage ? "#899c94" : club.colors[0], 0.42);
      for (const end of [-1, 1]) box(2.9, 1, 0.16, trackX + 2.1, 2.35, z + end * 5.65, "#65817e", 0.26);
    }
    for (let index = 0; index < 6; index += 1) createBlock(west, -siteInnerZ * 0.55 + index * 23, 17, 18, 2 + index % 3, palette[(index + 1) % palette.length], roofPalette[(index + 1) % roofPalette.length], index % 3 === 0 ? "apartments" : "terrace");
    if (majorTown) createLandmark(west - 42, north - 70, 31, 23, hotelFloors(8, 11, 16), `${club.city} Station Hotel`, true);
    return;
  }

  if (setting === "Waterside quay" || setting === "Harbour edge" || setting === "Riverside mills") {
    const verticalWater = setting !== "Waterside quay";
    const waterWidth = verticalWater ? 46 : siteInnerX * 2 + 155;
    const waterDepth = verticalWater ? siteInnerZ * 2 + 150 : 52;
    const waterX = setting === "Riverside mills" ? west - 155 : verticalWater ? east + 155 : 0;
    const waterZ = verticalWater ? 0 : north - 155;
    reserved.push({ x: waterX, z: waterZ, width: waterWidth + (verticalWater ? 12 : 0), depth: waterDepth + (verticalWater ? 0 : 12) });
    const water = new THREE.Mesh(new THREE.PlaneGeometry(waterWidth, waterDepth), new THREE.MeshPhysicalMaterial({ color: setting === "Waterside quay" ? "#315f68" : "#376a70", metalness: 0.34, roughness: 0.22, clearcoat: 0.8, transparent: true, opacity: 0.92 }));
    water.rotation.x = -Math.PI / 2;
    water.position.set(waterX, -0.04, waterZ);
    water.receiveShadow = true;
    scene.add(water);
    if (verticalWater) {
      box(5, 2.1, waterDepth, waterX - Math.sign(waterX) * 27, 0.85, waterZ, "#77786c", 0.92);
      box(9, 0.25, waterDepth - 8, waterX - Math.sign(waterX) * 22, 1.95, waterZ, "#c0b89f", 0.88);
      for (let index = 0; index < 4; index += 1) createBlock(west - 12, -siteInnerZ * 0.62 + index * 37, 28, 24, 2 + index % 2, "#805e47", "#545a54", "warehouse");
      const hotelX = waterX - Math.sign(waterX) * 38;
      createLandmark(hotelX, north - 28, 28, 20, hotelFloors(4, 7, 13), `${club.city} Quayside Hotel`, true);
    } else {
      box(waterWidth + 8, 2.2, 5.5, 0, 0.9, waterZ + waterDepth / 2 - 1, "#747468", 0.92);
      box(waterWidth - 4, 0.24, 10, 0, 1.95, waterZ + waterDepth / 2 + 4, "#b7b29f", 0.88);
      for (let index = 0; index < 4; index += 1) createBlock(-siteInnerX * 0.8 + index * siteInnerX * 0.53, north - 30, 30, 23, 1 + index % 2, "#815f4b", "#4e5753", "warehouse");
      createLandmark(-siteInnerX * 0.42, waterZ + waterDepth / 2 + 38, 30, 20, hotelFloors(4, 7, 12), `${club.city} Quay Hotel`, true);
    }
    // Working waterfronts have moorings and small craft beyond the quay wall.
    for (let boat = 0; boat < (majorTown ? 4 : 2); boat++) {
      const bx = verticalWater ? waterX + (boat % 2 ? 7 : -7) : -waterWidth * 0.32 + boat * waterWidth * 0.2;
      const bz = verticalWater ? -waterDepth * 0.3 + boat * waterDepth * 0.19 : waterZ + (boat % 2 ? 5 : -6);
      const hull = new THREE.Group();
      hull.position.set(bx, 0.08, bz);
      hull.rotation.y = verticalWater ? 0 : Math.PI / 2;
      const hullPart = (w: number, h: number, d: number, y: number, z: number, color: string) => {
        const part = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material(color, 0.55));
        part.position.set(0, y, z); hull.add(part);
      };
      hullPart(2.5, 0.9, 7, 0.38, 0, "#e1d9bd");
      hullPart(1.8, 0.7, 1.7, 0.36, -4, "#d4cbb0");
      hullPart(1.8, 1.35, 2.8, 1.35, 0.4, boat % 2 ? "#4f777b" : "#658171");
      hullPart(1.95, 0.17, 3, 2.1, 0.4, "#d8d2b9");
      scene.add(hull);
    }
    for (let crane = 0; crane < 2; crane += 1) {
      const x = verticalWater ? waterX - Math.sign(waterX) * 36 : -waterWidth * 0.28 + crane * waterWidth * 0.56;
      const z = verticalWater ? -waterDepth * 0.22 + crane * waterDepth * 0.44 : waterZ + waterDepth / 2 + 7;
      box(0.7, 20, 0.7, x, 10, z, "#b39b67", 0.56);
      beam(new THREE.Vector3(x, 18, z), new THREE.Vector3(x + 11, 18, z), 0.55, "#b39b67");
      beam(new THREE.Vector3(x + 9, 18, z), new THREE.Vector3(x + 9, 6, z), 0.25, "#c1ae7b");
    }
    return;
  }

  if (setting === "Industrial fringe") {
    for (let index = 0; index < 6; index += 1) createBlock(east, -siteInnerZ * 0.65 + index * 26, 38 + detail(index) * 0.7, 26, 1, index % 2 ? "#7f7667" : "#7d786b", "#4c5651", "warehouse");
    for (let chimney = 0; chimney < 3; chimney += 1) {
      const x = east + 28 + chimney * 14;
      const height = 23 + detail(chimney) * 1.7;
      box(3.4, height, 3.4, x, height / 2, north + 40, "#875e4c", 0.82);
      box(5, 1.3, 5, x, height + 0.6, north + 40, "#a38e75", 0.78);
    }
    createLandmark(west - 35, north - 28, 25, 21, 4, `${club.city} Works`, false);
    box(12, 0.2, siteInnerZ * 2.1, east - 14, 0.02, 0, "#414744", 0.98);
    return;
  }

  if (setting === "Parkland" || setting === "Hillside green") {
    // A parkland site is a green belt around a settlement, not an empty plane.
    // Run varied tree groups around the ground while leaving acquired parcels
    // clear for future club projects.
    for (let tree = 0; tree < 40; tree += 1) {
      const angle = (tree / 40) * Math.PI * 2;
      const radiusX = siteInnerX + 62 + (detail(tree + 40) % 5) * 9;
      const radiusZ = siteInnerZ + 56 + (detail(tree + 45) % 5) * 8;
      const x = Math.cos(angle) * radiusX;
      const z = Math.sin(angle) * radiusZ;
      addTree(x, z, 0.9 + (detail(tree) % 5) * 0.12);
    }
    if (setting === "Hillside green") for (let hill = 0; hill < 5; hill += 1) {
      const mound = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), material(hill % 2 ? "#617b53" : "#526f4b", 0.98, 0));
      mound.scale.set(42 + hill * 3, 15 + detail(hill) * 0.8, 31);
      mound.position.set(north + 10, 2, -siteInnerZ + hill * 16);
      mound.castShadow = true;
      mound.receiveShadow = true;
      scene.add(mound);
    }
    if (majorTown || (establishedTown && detail(22) % 3 === 0)) {
      createLandmark(east + 42, north - 38, 24, 19, majorTown ? 8 : 4, `${club.city} Country Hotel`, true);
    }
    // A village-side pub gives smaller parkland clubs a useful local landmark;
    // its name and position vary with the club's own town and ground.
    if (setting === "Parkland" && detail(31) % 3 !== 0) {
      const innX = siteInnerX * (detail(32) % 2 ? 0.46 : -0.46);
      const innZ = southRoadZ + 15;
      createLandmark(innX, innZ, 25, 18, 1, `${club.city} Matchday Inn`, false);
    }
    box(siteInnerX * 1.65, 0.14, 7, 0, -0.08, north + 28, "#b6b29d", 0.96);
    return;
  }

  if (setting === "Market streets") {
    for (let index = 0; index < 8; index += 1) {
      const x = -siteInnerX * 0.85 + index * (siteInnerX * 1.7 / 7);
      createBlock(x, north, 19 + detail(index) * 0.45, 17, 2 + index % 2, palette[(index + 3) % palette.length], "#514b45", "shops");
    }
    createLandmark(east + 38, north - 26, 30, 24, hotelFloors(5, 9, 16), `${club.city} Grand Hotel`, true);
    createLandmark(west - 35, north - 36, 24, 20, majorTown ? 11 : 5, `${club.city} Exchange`, false);
    // Larger clubs sit inside a proper skyline: give their market-street
    // grounds a locally named tower above the two-to-four-storey shop rows.
    if (majorTown) {
      createLandmark(west - 86, north - 18, 38, 28, 20 + detail(29) % 5, `${club.city} Exchange Tower`, true);
    }
    box(siteInnerX * 2.05, 0.16, 8, 0, -0.08, north + 19, "#444a45", 0.98);
    return;
  }

  for (let home = 0; home < 8; home += 1) {
    const x = west + 18 + (home % 4) * 44;
    const z = north + 18 - Math.floor(home / 4) * 39;
    createBlock(x, z, 19 + detail(home) * 0.5, 15 + detail(home + 2) * 0.35, 1 + home % 2, palette[(home + detail(1)) % palette.length], home % 2 ? "#554e45" : "#756454");
    addTree(x + 15, z + 13, 0.76);
  }
  const districtScale = clubStanding;
  const stadiumScale = groundCapacity;
  // Suburban grounds keep their housing and local roads, with a hotel or
  // business tower only when the club or town is large enough to support it.
  if (districtScale >= 46 || stadiumScale >= 25_000 || seed % 4 === 0) {
    createLandmark(east + 42, north - 32, 27, 21, stadiumScale >= 40_000 ? 12 : stadiumScale >= 25_000 ? 8 : 5, `${club.city} Stadium Hotel`, true);
  } else if (seed % 3 === 1) {
    createLandmark(west - 31, north - 28, 23, 18, 4, `${club.city} Social Club`, false);
  }
  box(siteInnerX * 1.6, 0.14, 8, 0, -0.08, north + 27, "#51554d", 0.98);
  } finally {
    // Local arrival spaces use a stable club seed and sit beyond the ground boundary.
    const plazaX = (seed % 2 ? 1 : -1) * siteInnerX * .38;
    const plazaZ = siteInnerZ + 16;
    const width = 20 + detail(81) * 1.1;
    box(width, .12, 10, plazaX, -.01, plazaZ, setting === "Market streets" ? "#a69a80" : "#888e7d", .95);
    for (let i=0;i<5;i++) {
      const x=plazaX-width/2+2+i*(width-4)/4;
      box(.65,.65,.65,x,.32,plazaZ+3.8,"#59635c");
      if (i%2===0) {
        box(2.1,.17,.65,x,.56,plazaZ-2.9,"#846e52");
        box(.18,.5,.5,x-.65,.27,plazaZ-2.9,"#515952");
        box(.18,.5,.5,x+.65,.27,plazaZ-2.9,"#515952");
      }
    }
    if (setting === "Market streets" || setting === "Dense terraces") {
      for (let i=0;i<3;i++) {
        const x=plazaX+(i-1)*4.2;
        box(3.2,.22,2.2,x,2.5,plazaZ,club.colors[(i+seed)%2]);
        box(.12,2.4,.12,x-1.4,1.2,plazaZ+.9,"#5a635d");
        box(.12,2.4,.12,x+1.4,1.2,plazaZ+.9,"#5a635d");
        box(2.9,.8,1.1,x,.45,plazaZ,"#8b7357");
      }
    }
    for (const candidate of planStadiumDistrictLots(pendingBuildings, roads, reserved, siteInnerX, siteInnerZ)) {
      buildings.push(candidate.footprint);
      candidate.render();
    }
    for (const tree of trees) {
      if (isStadiumTreeClearOfRoads(tree.x, tree.z, siteInnerX, siteInnerZ, tree.scale)
        && clearOfStadiumStreets(tree.x, tree.z, tree.scale, roads)
        && clearOfStadiumStreets(tree.x, tree.z, tree.scale, [...buildings, ...reserved]))
        placeTree(tree.x, tree.z, tree.scale);
    }
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const transform = new THREE.Object3D();
    for (const batch of boxBatches.values()) {
      const mesh = new THREE.InstancedMesh(geometry, material(batch.color, batch.roughness), batch.parts.length);
      batch.parts.forEach((part, index) => {
        transform.position.set(part.x, part.y, part.z);
        transform.scale.set(part.w, part.h, part.d);
        transform.updateMatrix();
        mesh.setMatrixAt(index, transform.matrix);
      });
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene.add(mesh);
    }
  }
}

