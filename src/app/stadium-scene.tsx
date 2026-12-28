"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties, MouseEvent } from "react";
import * as THREE from "three";
import ClubGroundArtwork from "./club-ground-artwork";
import { ClubCrestArt } from "./club-crest";
import { loadEntranceSign } from "./stadium-entrance-sign";
import { getMainStadiumStand } from "@/lib/stadium-main-stand";
import { getStadiumSignLayout } from "@/lib/stadium-sign-layout";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import type { Club, Position, StadiumSiteSetting } from "@/lib/game";
import { STAND_STRUCTURES, getConnectedStandBounds, getMatchedCornerTierBands, getStandDesign, getStandMaxTiers, getStandRowCount } from "@/lib/stadium-designs";
import { getFacilityFootprint } from "@/lib/stadium-facilities";
import { getStadiumEntryPlan } from "@/lib/stadium-entry";
import { getCampusAccessPlan } from "@/lib/stadium-access";
import { getStadiumSeatPalette } from "@/lib/stadium-seat-colors";
import type { StandSide } from "@/lib/stadium-designs";
import { campusPlotIsOwned, defaultFacilityPosition, getStadiumSiteDimensions, facilitySiteHasCollision, facilitySizeFactor, getStadiumLandAccessRoads, getStadiumLandParcel } from "@/lib/stadium-facilities";
import type { FacilitySiteFootprint, StadiumFacilityKey, StadiumLandSide } from "@/lib/stadium-facilities";
import type { Draft } from "./stadium-architect";
import { addStadiumContext } from "./stadium-context";
import { createStadiumDistrictTrees } from "./stadium-district-trees";
import { addStadiumConstructionDetails } from "./stadium-construction-details";
import { isStadiumTreeClearOfRoads, clearOfIllustratedStadiumRoads, getStadiumApproachStreets } from "@/lib/stadium-tree-clearance";
import { addStadiumForecourt } from "./stadium-forecourt";
import { addStadiumMatchdayDetails } from "./stadium-matchday-details";
import { stadiumCharacterSeed, getStadiumCharacter, stadiumSeatAccent } from "../lib/stadium-character";
import { stadiumCanopyHeight, stadiumCanopyRadius, stadiumFacilitiesCamera, stadiumRoofFinish } from "../lib/stadium-canopy";
import { getCornerEnvelope } from "../lib/stadium-corner-envelope";
import { getRoofStructure, roofStructureMembers, type RoofJoint } from "../lib/stadium-roof-structure";
import { getRetractableRoofOwner, getRetractableRoofSlats, type RetractableRoofPosition } from "../lib/stadium-retractable-roof";
import { createStructuralBeamBatch, type StructuralBeam } from "./stadium-structural-batch";
import { createCornerDeckShell } from "./stadium-corner-shell";
import { createCurvedStadiumDeck } from "./stadium-curved-deck";
import { stadiumDeckBow, stadiumDeckTangent } from "@/lib/stadium-deck-curve";
import { getCornerDeckSection, cornerTierAt, interpolateCorner } from "../lib/stadium-corner-joints";
import { getCornerRoofSection } from "../lib/stadium-corner-roof";
import type { LiveMatchAction, TacticalPhasePlan } from "@/lib/game";
import { getBroadcastCrowdReaction, getBroadcastFacingAngle, getBroadcastPlayerPose, getBroadcastRefereeTarget, getStadiumBroadcastFrame, stepBroadcastOfficial } from "@/lib/stadium-broadcast";
import { LIVE_MATCH_ACTION_SECONDS, LIVE_MATCH_SEQUENCE_SECONDS, getLivePlaybackAction, LIVE_SIMULATION_STEP_SECONDS, createLiveSimulationState, getLiveSimulationFrameDelta, interpolateLiveSimulation, resumeLiveSimulationPlaybackClock, stepLiveSimulation } from "@/lib/live-match-simulation";
import type { LiveSimulationPlaybackClock, LiveSimulationPlayer, LiveSimulationState } from "@/lib/live-match-simulation";
import { getStadiumStandTitle, StadiumDistrictBackdrop, StadiumSignageOverlay } from "./stadium-svg-details";

export type MatchSceneMarker = { id: string; clubId: string; team: "home" | "away"; attacksRight: boolean; position: Position; role?: string; formationRole?: string; instruction?: import("@/lib/game").PlayerTacticalInstruction; markPlayerId?: string; forceFoot?: "Either" | "Left" | "Right"; pressTargetIds?: string[]; pace?: number; stamina?: number; condition?: number; style?: "Possession" | "High press" | "Counter attack"; mentality?: "Attacking" | "Balanced" | "Cautious"; pressingIntensity?: number; defensiveLine?: number; passingTempo?: number; tacticalPhasePlan?: TacticalPhasePlan; attackingWidth?: number; defensiveCompactness?: number; x: number; z: number; color: string; secondaryColor?: string; number: number; name: string };
type Props = { landFocus?: { side: StadiumLandSide | null; sequence: number } | null; club: Club; draft: Draft; selectedStand: StandSide | null; onSelectStand: (side: StandSide) => void; placementFacility: StadiumFacilityKey | null; onPlaceFacility: (key: StadiumFacilityKey, position: { x: number; z: number }) => void; mode?: "facilities" | "match"; matchViewpoint?: "broadcast" | "stand"; matchMinute?: number; matchSpeed?: number; matchPlaying?: boolean; matchBreak?: "half-time" | "full-time" | null; matchPlayers?: MatchSceneMarker[]; matchActions?: LiveMatchAction[]; crowdFill?: number; externalFacilitiesFallback?: boolean; onSceneReady?: (ready: boolean) => void; onSceneUnavailable?: () => void; zoomCommand?: { direction: "in" | "out"; sequence: number } };
type ViewPreset = "Aerial" | "Campus" | "Broadcast" | "Pitch" | "Stand view" | "Matchday";

function facilitiesAerialCamera(draft: Draft): [number, number, number] {
  return stadiumFacilitiesCamera(getMainStadiumStand(draft.standTiers, draft.tiers), "Aerial");
}

const CAMERA: Record<ViewPreset, [number, number, number]> = {
  Aerial: [148, 166, 148],
  // A lower campus angle keeps the town in view while showing the stadium's
  // brick, steel, glazed frontage and named stand signs at laptop and phone sizes.
  Campus: [130, 95, 130],
  Broadcast: [190, 135, 190],
  Pitch: [140, 65, 140],
  "Stand view": [12, 11, 39],
  // The broadcast frame is calculated from the saved stadium dimensions below.
  // This fallback keeps the match view aimed at the pitch while it initializes.
  Matchday: [0, 28, 38],
};

function getLiveActionSignature(actions: LiveMatchAction[]) {
  return actions.map((action) => `${action.id}:${action.clubId}:${action.type}:${action.playerId}:${action.targetPlayerId}:${action.goalkeeperId}:${action.shotOutcome}:${action.reboundPlayerId}:${action.reboundX}:${action.reboundY}:${action.x}:${action.y}:${action.targetX}:${action.targetY}`).join("|");
}

function StadiumSceneFallback({ club, draft, selectedStand, placementFacility, onSelectStand, onPlaceFacility, mode = "facilities", unavailable }: Props & { unavailable: boolean }) {
  const primary = club.colors?.[0] ?? "#315c49";
  const secondary = club.colors?.[1] ?? "#d9e993";
  const site = draft.siteSetting ?? club.stadium.siteSetting ?? "Suburban campus";
  const facadeColours: Record<string, string> = { "Brick & stone": "#9a6d4e", "Curtain glass": "#71979a", "Ribbed metal": "#78817d", "Exposed concrete": "#888a81", "Open terrace": "#685a49" };
  const stand = (side: StandSide, points: string, x: number, y: number) => <g
    key={side}
    className={`stadium-fallback-stand ${selectedStand === side ? "selected" : ""}`}
    role="button"
    tabIndex={0}
    aria-label={`Select ${side} stand`}
    onClick={(event) => { event.stopPropagation(); onSelectStand(side); }}
    onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onSelectStand(side); } }}
  >
    <polygon points={points} fill={draft.standSeatColors[side] ?? primary} stroke={facadeColours[draft.standFacades[side]] ?? "#78817d"} strokeWidth="7" />
    <polygon points={points} fill="none" stroke={selectedStand === side ? secondary : "#d9e0cd"} strokeWidth={selectedStand === side ? 5 : 2} />
    <path d={side === "north" || side === "south" ? `M${x - 104} ${y - 5}h208 M${x - 102} ${y + 2}h204 M${x - 98} ${y + 9}h196` : `M${x - 5} ${y - 32}v64 M${x + 2} ${y - 29}v58 M${x + 9} ${y - 25}v50`} fill="none" stroke="#dce3d0" strokeOpacity=".62" strokeWidth="2" />
    <text x={x} y={y + 4} textAnchor="middle">{side.toUpperCase()} · {draft.standTiers[side]} TIER</text>
  </g>;
  const place = (event: MouseEvent<SVGSVGElement>) => {
    if (!placementFacility || mode === "match") return;
    const bounds = event.currentTarget.getBoundingClientRect();
    onPlaceFacility(placementFacility, {
      x: Math.round(((event.clientX - bounds.left) / bounds.width - .5) * 360),
      z: Math.round(((event.clientY - bounds.top) / bounds.height - .5) * 280),
    });
  };
  return <div className={`stadium-scene-fallback ${unavailable ? "unavailable" : ""} ${placementFacility && mode !== "match" ? "placing" : ""}`} aria-label="Illustrated stadium and campus preview">
    <svg viewBox="0 0 1000 600" role="group" aria-label={`${club.stadium.name} with surrounding roads and campus`} onClick={place}>
      <defs>
        <linearGradient id="fallback-sky" x2="0" y2="1"><stop stopColor="#91a8a7" /><stop offset="1" stopColor="#d6d4c3" /></linearGradient>
        <linearGradient id="fallback-ground" x2="0" y2="1"><stop stopColor="#6d9e56" /><stop offset=".46" stopColor="#4d8048" /><stop offset="1" stopColor="#32613a" /></linearGradient>
        <linearGradient id="fallback-roof" x2=".2" y2="1"><stop stopColor={secondary} /><stop offset=".42" stopColor="#c7d4b9" /><stop offset="1" stopColor="#819b7a" /></linearGradient>
        <linearGradient id="fallback-facade" x2="0" y2="1"><stop stopColor="#8b8a7f" /><stop offset=".52" stopColor="#58645d" /><stop offset="1" stopColor="#2d3d38" /></linearGradient>
        <pattern id="fallback-seats" width="12" height="8" patternUnits="userSpaceOnUse"><rect width="12" height="8" fill={primary} /><path d="M0 2h12M0 6h12" stroke={secondary} strokeOpacity=".5" strokeWidth="2" /><path d="M6 0v8" stroke="#f1eacb" strokeOpacity=".26" /></pattern>
        <filter id="fallback-shadow" x="-30%" y="-30%" width="160%" height="180%"><feDropShadow dx="0" dy="12" stdDeviation="12" floodColor="#102018" floodOpacity=".42" /></filter>
      </defs>
      <rect width="1000" height="600" fill="url(#fallback-sky)" />
      <path d="M0 375 170 330 283 389 418 334 602 390 767 327 1000 390v210H0Z" fill="url(#fallback-ground)" />
      <path d="M-30 469 345 285M-18 532 406 324M600 600 1040 387M-80 287 1040 536" fill="none" stroke="#424b48" strokeWidth="32" opacity=".9" />
      <path d="M-30 469 345 285M-18 532 406 324M600 600 1040 387M-80 287 1040 536" fill="none" stroke="#d1c9a8" strokeWidth="2" strokeDasharray="13 13" opacity=".65" />
      <StadiumDistrictBackdrop club={club} site={site} accent={secondary} />
      {Array.from({ length: site === "Parkland" || site === "Hillside green" ? 20 : 13 }, (_, index) => {
        const x = 25 + index * 61;
        const y = 438 + Math.sin(index * 2.1 + club.id.length) * 18;
        const scale = 0.76 + ((index * 5 + club.id.length) % 5) * 0.09;
        if (!clearOfIllustratedStadiumRoads(x, y, 13 * scale)) return null;
        return <g key={`tree-${index}`}><ellipse cx={x + 2} cy={y + 5} rx={9 * scale} ry={4 * scale} fill="#263b2c" opacity=".38" /><rect x={x - 2 * scale} y={y - 2 * scale} width={4 * scale} height={14 * scale} fill="#614d36" /><circle cx={x} cy={y - 8 * scale} r={12 * scale} fill={index % 2 ? "#477843" : "#71924d"} /><circle cx={x - 4 * scale} cy={y - 13 * scale} r={7.5 * scale} fill="#8caa61" /></g>;
      })}
      <path d="M127 375 500 176 873 375 500 548Z" fill="#73766c" opacity=".58" />
      <path d="M160 346 500 159 840 346 500 533Z" fill="#d0cbb4" stroke="#f3f0dd" strokeWidth="4" filter="url(#fallback-shadow)" />
      <path d="M180 332 500 506 820 332v34L500 545 180 366Z" fill="url(#fallback-facade)" stroke="#d6d4c4" strokeWidth="2" />
      <path d="M200 324 500 487 800 324 500 164Z" fill="#263b31" stroke="#e8e5d5" strokeWidth="3" />
      <path d="M230 310 500 456 770 310 500 181Z" fill="url(#fallback-seats)" stroke="#cad4c5" strokeWidth="3" />
      {stand("north", "255,295 500,185 745,295 690,315 500,228 310,315", 500, 272)}
      {stand("south", "255,320 310,300 500,387 690,300 745,320 500,435", 500, 366)}
      {stand("west", "255,295 310,315 310,370 255,345", 286, 326)}
      {stand("east", "745,295 690,315 690,370 745,345", 714, 326)}
      <path d="M500 250 650 315 500 395 350 315Z" fill="#427b47" stroke="#e2ead4" strokeWidth="2" />
      <path d="M500 250v145m-150-80h300m-205-44v89m110-89v89m-110-45a45 45 0 1 0 90 0a45 45 0 1 0 -90 0" fill="none" stroke="#eaf0dc" strokeWidth="2" opacity=".85" />
      <path d="M183 329 500 156 817 329" fill="none" stroke="url(#fallback-roof)" strokeWidth="17" strokeLinecap="round" />
      <path d="M229 303 500 165 771 303" fill="none" stroke="#e4e5da" strokeWidth="7" opacity=".85" />
      <path d="M458 187 500 164 542 187" fill="none" stroke={secondary} strokeWidth="5" />
      <g transform="translate(70 428)"><rect width="132" height="70" rx="5" fill="#39443b" stroke="#c7c5b5" strokeWidth="3" /><path d="M10 20h112M10 35h112M10 50h112" stroke="#e0dbc2" strokeWidth="2" strokeDasharray="7 7" />{[20,52,84,112].map((x) => <rect key={x} x={x} y="5" width="12" height="8" rx="2" fill="#dfe4d8" />)}<text x="66" y="64" textAnchor="middle">CAR PARK</text></g>
      <g transform="translate(782 407)"><rect width="126" height="54" rx="3" fill="#79583f" stroke="#e6d9b8" strokeWidth="3" /><path d="M-5 5 63 -20 131 5Z" fill={primary} stroke="#e6d9b8" strokeWidth="2" /><rect x="12" y="20" width="20" height="25" fill="#d2c8a4" /><rect x="46" y="16" width="34" height="29" fill="#5f8177" /><text x="63" y="50" textAnchor="middle">CLUB SHOP</text></g>
      <StadiumSignageOverlay club={club} draft={draft} primary={primary} accent={secondary} />
      <text x="500" y="579" textAnchor="middle" className="stadium-fallback-caption">{club.stadium.name} · {site} · {draft.capacity.toLocaleString("en-GB")} CAPACITY</text>
    </svg>
    <span className="stadium-fallback-status">{placementFacility && mode !== "match" ? "Click the campus to place this project" : unavailable ? "Click a stand to plan an upgrade · illustrated campus view" : "Preparing 360° view · click a stand to select it"}</span>
  </div>;
}

function buildPitchTexture(draft: Draft) {
  const canvas = document.createElement("canvas");
  canvas.width = 2100;
  canvas.height = 1360;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.CanvasTexture(canvas);
  const quality = draft.pitchCondition;
  const green = draft.pitchSurface === "Hybrid 5G" ? [46, 118, 64] : quality > 75 ? [50, 116, 61] : quality > 50 ? [93, 116, 61] : [123, 103, 60];
  ctx.fillStyle = `rgb(${green[0]},${green[1]},${green[2]})`;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const pitchIdentity = stadiumCharacterSeed(draft.name + ":pitch-mowing");
  const stripeCount = [14, 16, 18, 20][pitchIdentity % 4];
  for (let stripe = 0; stripe < stripeCount; stripe += 1) {
    if (stripe % 2 === 0) {
      ctx.fillStyle = draft.pitchSurface === "Hybrid 5G" ? "rgba(111,177,93,.15)" : "rgba(115,163,89,.15)";
      const stripeWidth = canvas.width / stripeCount;
      ctx.fillRect(stripe * stripeWidth, 0, stripeWidth, canvas.height);
    }
  }
  let grassSeed = 9029 + Math.round(quality * 73) + draft.capacity;
  const grassRandom = () => { grassSeed = (Math.imul(grassSeed, 1664525) + 1013904223) >>> 0; return grassSeed / 4_294_967_296; };
  ctx.lineWidth = 1.15;
  for (let blade = 0; blade < 8_500; blade += 1) {
    const x = grassRandom() * canvas.width;
    const y = grassRandom() * canvas.height;
    ctx.strokeStyle = grassRandom() > .5 ? "rgba(226,239,198,.08)" : "rgba(10,39,25,.085)";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 1.5 + grassRandom() * 3, y - 1 + grassRandom() * 2);
    ctx.stroke();
  }
  if (quality < 70) {
    ctx.fillStyle = `rgba(171,147,82,${(70 - quality) / 190})`;
    [[560, 470, 122, 78], [980, 780, 110, 61], [1530, 490, 92, 67], [1040, 255, 64, 49]].forEach(([x, y, w, h]) => {
      ctx.beginPath(); ctx.ellipse(x, y, w, h, 0.2, 0, Math.PI * 2); ctx.fill();
    });
  }
  const insetX = 6;
  const pixelsPerMetre = (canvas.width - insetX * 2) / 105;
  const pitchWidth = 105 * pixelsPerMetre;
  const pitchHeight = 68 * pixelsPerMetre;
  const insetY = (canvas.height - pitchHeight) / 2;
  const centerY = insetY + pitchHeight / 2;
  // Subtle wear in the goalmouths and central channel, beneath the markings.
  for (const goalX of [insetX, insetX + pitchWidth]) {
    const wear = ctx.createRadialGradient(goalX, centerY, 0, goalX, centerY, pixelsPerMetre * 5);
    wear.addColorStop(0, draft.pitchCondition < 75 ? "rgba(150,112,69,.32)" : "rgba(147,118,72,.13)");
    wear.addColorStop(1, "rgba(150,112,69,0)");
    ctx.fillStyle = wear;
    ctx.fillRect(goalX - pixelsPerMetre * 5, centerY - pixelsPerMetre * 5, pixelsPerMetre * 10, pixelsPerMetre * 10);
  }
  ctx.strokeStyle = "rgba(244,247,229,.91)";
  ctx.lineWidth = 2;
  ctx.strokeRect(insetX, insetY, pitchWidth, pitchHeight);
  ctx.beginPath(); ctx.moveTo(insetX + pitchWidth / 2, insetY); ctx.lineTo(insetX + pitchWidth / 2, insetY + pitchHeight); ctx.stroke();
  const centreRadius = 9.15 * pixelsPerMetre;
  ctx.beginPath(); ctx.arc(insetX + pitchWidth / 2, centerY, centreRadius, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = "#f0f1df";
  ctx.beginPath(); ctx.arc(insetX + pitchWidth / 2, centerY, 2.2, 0, Math.PI * 2); ctx.fill();
  const penaltyAreaDepth = 16.5 * pixelsPerMetre;
  const penaltyAreaWidth = 40.32 * pixelsPerMetre;
  const goalAreaDepth = 5.5 * pixelsPerMetre;
  const goalAreaWidth = 18.32 * pixelsPerMetre;
  const penaltySpotOffset = 11 * pixelsPerMetre;
  const rightGoalLine = insetX + pitchWidth;
  const penaltySpots = [insetX + penaltySpotOffset, rightGoalLine - penaltySpotOffset];
  ctx.strokeRect(insetX, centerY - penaltyAreaWidth / 2, penaltyAreaDepth, penaltyAreaWidth);
  ctx.strokeRect(rightGoalLine - penaltyAreaDepth, centerY - penaltyAreaWidth / 2, penaltyAreaDepth, penaltyAreaWidth);
  ctx.strokeRect(insetX, centerY - goalAreaWidth / 2, goalAreaDepth, goalAreaWidth);
  ctx.strokeRect(rightGoalLine - goalAreaDepth, centerY - goalAreaWidth / 2, goalAreaDepth, goalAreaWidth);
  ctx.beginPath(); ctx.arc(penaltySpots[0], centerY, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(penaltySpots[1], centerY, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.rect(insetX, insetY, pitchWidth, pitchHeight); ctx.clip();
  ctx.beginPath(); ctx.arc(penaltySpots[0], centerY, centreRadius, -0.88, 0.88); ctx.stroke();
  ctx.beginPath(); ctx.arc(penaltySpots[1], centerY, centreRadius, Math.PI - 0.88, Math.PI + 0.88); ctx.stroke();
  ctx.restore();
  for (const y of [insetY, insetY + pitchHeight]) {
    ctx.beginPath();
    if (y < centerY) ctx.arc(insetX, y, pixelsPerMetre, 0, Math.PI / 2);
    else ctx.arc(insetX, y, pixelsPerMetre, -Math.PI / 2, 0);
    ctx.stroke();
    ctx.beginPath();
    if (y < centerY) ctx.arc(rightGoalLine, y, pixelsPerMetre, Math.PI / 2, Math.PI);
    else ctx.arc(rightGoalLine, y, pixelsPerMetre, Math.PI, Math.PI * 1.5);
    ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function buildStadiumSkyTexture(matchday = false) {
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 1024;
  const context = canvas.getContext("2d");
  if (!context) return null;
  const sky = context.createLinearGradient(0, 0, 0, canvas.height);
  sky.addColorStop(0, matchday ? "#16487f" : "#4b7790");
  sky.addColorStop(0.37, matchday ? "#5798cf" : "#91bdca");
  sky.addColorStop(0.55, matchday ? "#a9d9f2" : "#d2e5dc");
  sky.addColorStop(0.72, matchday ? "#e3f1f1" : "#f0e2c5");
  sky.addColorStop(1, matchday ? "#a9ced8" : "#b8d0b5");
  context.fillStyle = sky;
  context.fillRect(0, 0, canvas.width, canvas.height);

  if (matchday) {
    const sun = context.createRadialGradient(1510, 245, 8, 1510, 245, 210);
    sun.addColorStop(0, "rgba(255,251,229,.78)");
    sun.addColorStop(0.08, "rgba(255,246,218,.32)");
    sun.addColorStop(0.38, "rgba(252,248,230,.09)");
    sun.addColorStop(1, "rgba(252,248,230,0)");
    context.fillStyle = sun;
    context.fillRect(1290, 35, 440, 420);
  }

  // Broad, low-opacity cloud bands keep the 360° background soft and natural
  // without distracting from stand-selection highlights and build previews.
  let seed = 612_047;
  const random = () => { seed = (seed * 48_271) % 2_147_483_647; return seed / 2_147_483_647; };
  context.save();
  context.filter = "blur(18px)";
  for (let cloud = 0; cloud < 34; cloud += 1) {
    const x = random() * canvas.width;
    const y = 95 + random() * 385;
    const width = 75 + random() * 230;
    const height = 9 + random() * 31;
    const alpha = 0.035 + random() * 0.075;
    context.fillStyle = `rgba(247,248,235,${alpha})`;
    context.beginPath();
    context.ellipse(x, y, width, height, (random() - 0.5) * 0.12, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.ellipse(x - width * 0.38, y + height * 0.26, width * 0.35, height * 0.72, 0, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 8;
  return texture;
}

function buildParkingTexture(surface: "gravel" | "asphalt") {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const context = canvas.getContext("2d");
  if (!context) return new THREE.CanvasTexture(canvas);
  context.fillStyle = surface === "gravel" ? "#847b68" : "#343a37";
  context.fillRect(0, 0, canvas.width, canvas.height);
  let seed = surface === "gravel" ? 8317 : 2191;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const palette = surface === "gravel"
    ? ["#b8aa8a", "#655f51", "#988d75", "#d1c5a4", "#736a58"]
    : ["#414844", "#2b312f", "#4b504c", "#383e3b"];
  for (let pebble = 0; pebble < (surface === "gravel" ? 1800 : 680); pebble += 1) {
    context.globalAlpha = surface === "gravel" ? 0.28 + random() * 0.3 : 0.12 + random() * 0.17;
    context.fillStyle = palette[Math.floor(random() * palette.length)];
    const radius = surface === "gravel" ? 0.45 + random() * 1.8 : 0.6 + random() * 2.4;
    context.beginPath();
    context.ellipse(random() * canvas.width, random() * canvas.height, radius * 1.4, radius, random() * Math.PI, 0, Math.PI * 2);
    context.fill();
  }
  context.globalAlpha = 1;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function buildForecourtTexture(surface: "concrete" | "asphalt") {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const context = canvas.getContext("2d");
  if (!context) return new THREE.CanvasTexture(canvas);
  context.fillStyle = surface === "concrete" ? "#989a93" : "#4b504c";
  context.fillRect(0, 0, canvas.width, canvas.height);
  let seed = surface === "concrete" ? 63017 : 38197;
  const random = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
  const palette = surface === "concrete"
    ? ["#b1b2aa", "#858780", "#a4a59d", "#777a73"]
    : ["#585d59", "#3d423e", "#484d49", "#414642"];
  for (let fleck = 0; fleck < (surface === "concrete" ? 780 : 1250); fleck += 1) {
    context.globalAlpha = surface === "concrete" ? 0.12 + random() * 0.12 : 0.1 + random() * 0.16;
    context.fillStyle = palette[Math.floor(random() * palette.length)];
    const size = surface === "concrete" ? 1 + random() * 3 : 0.6 + random() * 2.2;
    context.fillRect(random() * canvas.width, random() * canvas.height, size, size * (0.55 + random()));
  }
  if (surface === "concrete") {
    context.globalAlpha = 0.36;
    context.strokeStyle = "#555a55";
    context.lineWidth = 2;
    for (let position = 0; position <= canvas.width; position += 128) {
      context.beginPath(); context.moveTo(position, 0); context.lineTo(position, canvas.height); context.stroke();
      context.beginPath(); context.moveTo(0, position); context.lineTo(canvas.width, position); context.stroke();
    }
  }
  context.globalAlpha = 1;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(surface === "concrete" ? 0.095 : 0.12, surface === "concrete" ? 0.095 : 0.12);
  texture.anisotropy = 4;
  return texture;
}

function buildStandFacadeMaterial(facade: string, color: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 1536;
  canvas.height = 768;
  const context = canvas.getContext("2d");
  if (!context) return new THREE.MeshStandardMaterial({ color, roughness: .84 });
  context.fillStyle = color;
  context.fillRect(0, 0, canvas.width, canvas.height);
  let seed = 17923;
  const random = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
  if (facade === "Brick & stone") {
    const mortar = "#b5a99a";
    const brickColors = ["#ffffff12", "#12161412", "#795d4b18", "#ddc5a30c"];
    const brickWidth = 48;
    const brickHeight = 20;
    context.fillStyle = mortar;
    for (let y = 0, row = 0; y <= canvas.height; y += brickHeight, row += 1) {
      context.fillRect(0, y, canvas.width, 1.6);
      const offset = row % 2 ? brickWidth / 2 : 0;
      for (let x = -brickWidth; x <= canvas.width; x += brickWidth) {
        context.fillRect(x + offset, y, 1.4, brickHeight);
        context.fillStyle = brickColors[Math.floor(random() * brickColors.length)];
        context.fillRect(x + offset + 3, y + 2, brickWidth - 5, brickHeight - 3);
        context.fillStyle = mortar;
      }
    }
    for (let x = 18; x < canvas.width; x += 192) {
      context.fillStyle = "#18201d";
      context.fillRect(x, 78, 98, 208);
      context.fillStyle = "#b6c8c0";
      context.fillRect(x + 7, 86, 84, 190);
      context.fillStyle = "#ffffff40";
      for (let pane = 1; pane < 4; pane += 1) context.fillRect(x + 7 + pane * 21, 86, 2, 190);
      context.fillStyle = "#18201d";
      context.fillRect(x - 3, 72, 104, 9);
      context.fillRect(x - 3, 283, 104, 9);
    }
    context.fillStyle = "#161c19";
    context.fillRect(0, 310, canvas.width, 24);
    context.fillStyle = "#d8d1c3";
    context.fillRect(0, 311, canvas.width, 3);
    context.fillRect(0, 330, canvas.width, 2);
  } else if (facade === "Ribbed metal") {
    const panels = ["#ffffff08", "#111a180d", "#ffffff12", "#28312c0b"];
    for (let x = 0; x < canvas.width; x += 96) {
      context.fillStyle = panels[Math.floor(random() * panels.length)];
      context.fillRect(x + 2, 0, 91, canvas.height);
      context.fillStyle = "#17211f55";
      context.fillRect(x, 0, 2, canvas.height);
      context.fillStyle = "#ffffff2a";
      context.fillRect(x + 4, 0, 2, canvas.height);
      context.fillStyle = "#ffffff14";
      context.fillRect(x + 8, 0, 1, canvas.height);
      for (const y of [22, canvas.height - 26]) {
        context.beginPath();
        context.arc(x + 48, y, 2.1, 0, Math.PI * 2);
        context.fillStyle = "#d5ddd733";
        context.fill();
      }
    }
    for (let y = 32; y < canvas.height; y += 192) {
      context.fillStyle = "#151c1966";
      context.fillRect(0, y, canvas.width, 3);
      context.fillStyle = "#ffffff20";
      context.fillRect(0, y + 4, canvas.width, 1);
    }
    const sheen = context.createLinearGradient(0, 0, canvas.width, 0);
    sheen.addColorStop(0, "#ffffff00"); sheen.addColorStop(.47, "#ffffff20"); sheen.addColorStop(.58, "#ffffff06"); sheen.addColorStop(1, "#ffffff00");
    context.fillStyle = sheen; context.fillRect(0, 0, canvas.width, canvas.height);
  } else if (facade === "Curtain glass") {
    context.fillStyle = "#23333a"; context.fillRect(0, 0, canvas.width, canvas.height);
    const glassColors = ["#a9c9ce", "#6e969d", "#bdd3d3", "#58767e", "#d6d8c6", "#638b92"];
    for (let row = 0; row < 5; row += 1) for (let column = 0; column < 18; column += 1) {
      const x = column * 86 + 7; const y = row * 120 + 8;
      context.fillStyle = "#121b20"; context.fillRect(x - 4, y - 4, 78, 110);
      context.fillStyle = glassColors[Math.floor(random() * glassColors.length)]; context.globalAlpha = .44 + random() * .28;
      context.fillRect(x, y, 70, 102);
      context.globalAlpha = .18; context.fillStyle = "#ffffff";
      context.beginPath(); context.moveTo(x + 5, y + 5); context.lineTo(x + 22, y + 5); context.lineTo(x + 8, y + 96); context.lineTo(x, y + 96); context.fill();
      if (random() > .69) { context.globalAlpha = .62; context.fillStyle = "#ffdba0"; context.fillRect(x + 13, y + 48, 31, 3); }
      context.globalAlpha = 1;
    }
    context.fillStyle = "#172128"; context.fillRect(0, 0, canvas.width, 10); context.fillRect(0, 614, canvas.width, 12);
    context.fillStyle = "#d4e0dc44";
    for (let x = 0; x <= canvas.width; x += 86) context.fillRect(x, 0, 4, 630);
    for (let y = 0; y <= 600; y += 120) context.fillRect(0, y, canvas.width, 4);
  } else {
    const panelColors = ["#ffffff12", "#10181612", "#b6c7bc0b", "#27312d13"];
    for (let row = 0; row < 8; row += 1) for (let column = 0; column < 16; column += 1) {
      const x = column * 96; const y = row * 96;
      context.fillStyle = panelColors[Math.floor(random() * panelColors.length)];
      context.fillRect(x + 2, y + 2, 92, 92);
      context.strokeStyle = "#1017134d"; context.lineWidth = 2; context.strokeRect(x + 2, y + 2, 92, 92);
      if (random() > .68) {
        context.fillStyle = "#202a25"; context.fillRect(x + 20, y + 21, 53, 43);
        context.fillStyle = "#8caaa0"; context.globalAlpha = .62; context.fillRect(x + 24, y + 25, 45, 34); context.globalAlpha = 1;
      }
      context.fillStyle = "#e0d7bd";
      for (const cx of [x + 8, x + 87]) for (const cy of [y + 8, y + 87]) { context.beginPath(); context.arc(cx, cy, 1.8, 0, Math.PI * 2); context.fill(); }
    }
    context.fillStyle = "#17211f"; context.fillRect(0, 664, canvas.width, 28);
    context.fillStyle = "#ffffff20"; context.fillRect(0, 665, canvas.width, 2);
    context.fillStyle = "#a9b7ad"; context.fillRect(0, 691, canvas.width, 5);
    for (let patch = 0; patch < 5200; patch += 1) {
      context.globalAlpha = .014 + random() * .043;
      context.fillStyle = random() > .48 ? "#ffffff" : "#111a18";
      const size = 1 + random() * 8;
      context.fillRect(random() * canvas.width, random() * canvas.height, size, size * (.2 + random() * .8));
    }
    context.globalAlpha = 1;
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(5, 2.3);
  map.anisotropy = 6;
  return new THREE.MeshStandardMaterial({ map, color: "#ffffff", roughness: facade === "Ribbed metal" ? .63 : .9, metalness: facade === "Ribbed metal" ? .22 : .01 });
}

function buildRoofPanelTexture(roofType: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 1024;
  const context = canvas.getContext("2d");
  if (!context) return new THREE.CanvasTexture(canvas);
  const glazed = roofType === "Glazed shell";
  const base = context.createLinearGradient(0, 0, 0, canvas.height);
  base.addColorStop(0, glazed ? "#e1ece7" : "#dce3dd");
  base.addColorStop(0.36, glazed ? "#a8c3bf" : "#a8b5ae");
  base.addColorStop(1, glazed ? "#667e7c" : "#68756f");
  context.fillStyle = base;
  context.fillRect(0, 0, canvas.width, canvas.height);
  const panelWidth = 128;
  const panelHeight = 128;
  for (let row = 0; row < canvas.height / panelHeight; row += 1) for (let column = 0; column < canvas.width / panelWidth; column += 1) {
    const x = column * panelWidth; const y = row * panelHeight;
    const shade = (row + column) % 2 === 0 ? "#ffffff0c" : "#15211e12";
    context.fillStyle = shade; context.fillRect(x + 3, y + 3, panelWidth - 6, panelHeight - 6);
    if (glazed) {
      const reflections = context.createLinearGradient(x, y, x + panelWidth, y + panelHeight);
      reflections.addColorStop(0, "#e9f5ef35"); reflections.addColorStop(.3, "#c9e7df05"); reflections.addColorStop(.7, "#ffffff2b"); reflections.addColorStop(1, "#344e5040");
      context.fillStyle = reflections; context.fillRect(x + 4, y + 4, panelWidth - 8, panelHeight - 8);
    }
    context.strokeStyle = "#24322e42"; context.lineWidth = 2; context.strokeRect(x + 2, y + 2, panelWidth - 4, panelHeight - 4);
    context.strokeStyle = "#f0f5ef34"; context.lineWidth = 1;
    context.beginPath(); context.moveTo(x + 5, y + 5); context.lineTo(x + panelWidth - 5, y + 5); context.stroke();
    for (const boltX of [x + 8, x + panelWidth - 8]) for (const boltY of [y + 8, y + panelHeight - 8]) {
      context.beginPath(); context.arc(boltX, boltY, 2, 0, Math.PI * 2); context.fillStyle = "#19262265"; context.fill();
    }
  }
  if (!glazed) {
    const streak = context.createLinearGradient(0, 0, 0, canvas.height);
    streak.addColorStop(0, "#17211c00"); streak.addColorStop(.62, "#17211c00"); streak.addColorStop(1, "#17211c35");
    context.fillStyle = streak; context.fillRect(0, 0, canvas.width, canvas.height);
    for (let rib = 0; rib < canvas.width; rib += 256) {
      context.fillStyle = "#eff5ee50"; context.fillRect(rib + 3, 0, 3, canvas.height);
      context.fillStyle = "#1f2c2840"; context.fillRect(rib + 8, 0, 2, canvas.height);
    }
  }
  const edgeShade = context.createLinearGradient(0, 0, 0, canvas.height);
  edgeShade.addColorStop(0, "#ffffff22"); edgeShade.addColorStop(.08, "#ffffff00"); edgeShade.addColorStop(.9, "#15201d00"); edgeShade.addColorStop(1, "#15201d42");
  context.fillStyle = edgeShade; context.fillRect(0, 0, canvas.width, canvas.height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

function buildPitchAdvertisementTexture(club: Club, title: string, detail: string, index: number, digital: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 192;
  const context = canvas.getContext("2d");
  if (!context) return new THREE.CanvasTexture(canvas);

  const backgrounds = [club.colors[0], "#f3ead4", "#102532", "#2c765d", "#bd654b", "#d9b747", "#087f79", "#704a91"];
  const background = backgrounds[index % backgrounds.length];
  const lightBackground = index % backgrounds.length === 1 || index % backgrounds.length === 5;
  const foreground = lightBackground ? "#17252a" : "#fff8e6";
  context.fillStyle = background;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = club.colors[1];
  context.fillRect(0, 0, 18, canvas.height);
  context.fillRect(canvas.width - 18, 0, 18, canvas.height);
  context.fillStyle = lightBackground ? "#ffffff" : "#07171d";
  context.globalAlpha = digital ? 0.06 : 0.02;
  context.fillRect(18, 0, canvas.width - 36, canvas.height);
  context.globalAlpha = 1;
  context.textAlign = "center";
  context.textBaseline = "middle";
  const titleSize = Math.max(58, Math.min(104, 1660 / Math.max(14, title.length * 0.68)));
  context.font = `800 ${titleSize}px Arial, sans-serif`;
  context.fillStyle = foreground;
  context.fillText(title.toUpperCase(), canvas.width / 2, 72, canvas.width - 80);
  context.font = "700 29px Arial, sans-serif";
  context.fillStyle = lightBackground ? "#44565a" : "#e8d79c";
  context.fillText(detail.toUpperCase(), canvas.width / 2, 147, canvas.width - 90);
  context.strokeStyle = lightBackground ? "#283b3c" : club.colors[1];
  context.globalAlpha = 0.82;
  context.lineWidth = 4;
  context.strokeRect(22, 8, canvas.width - 44, canvas.height - 16);
  context.globalAlpha = 1;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function buildCrowdOccupancyTexture(source: CanvasImageSource, attendance: number, seed: number, awayColors?: { primary: string; secondary: string }, homeColors?: { primary: string; secondary: string }) {
  const canvas = document.createElement("canvas");
  // A wider atlas preserves the shape of each supporter and gives a long stand
  // enough unique faces before the texture repeats across the seating bank.
  // Preserve more of the 8k source photography. The old 2048×512 atlas
  // downsampled each 2048px supporter panel to just 512px before it reached
  // the stand, which made people read as coloured specks from the broadcast.
  canvas.width = window.innerWidth < 760 ? 1536 : 3072;
  canvas.height = 768;
  const context = canvas.getContext("2d");
  if (!context) return new THREE.CanvasTexture(canvas);
  const image = source as {
    width?: number;
    height?: number;
    naturalWidth?: number;
    naturalHeight?: number;
    videoWidth?: number;
    videoHeight?: number;
  };
  const sourceWidth = image.naturalWidth || image.videoWidth || image.width || canvas.width;
  const sourceHeight = image.naturalHeight || image.videoHeight || image.height || canvas.height;
  const sourceCropSize = Math.min(sourceHeight, Math.floor(sourceWidth / 4));
  const panels = canvas.width / canvas.height;
  const firstPanel = Math.abs(Math.floor(seed)) % 4;
  for (let panel = 0; panel < panels; panel += 1) {
    const sourcePanel = (firstPanel + panel * (seed % 2 === 0 ? 1 : 3)) % 4;
    const sourceX = Math.min(sourceWidth - sourceCropSize, Math.max(0, sourcePanel * sourceCropSize));
    const targetX = panel * canvas.height;
    context.save();
    if (Math.floor(seed / 2) % 2 === 1 && panel % 2 === 1) {
      context.translate(targetX * 2 + canvas.height, 0);
      context.scale(-1, 1);
    }
    context.drawImage(source, sourceX, 0, sourceCropSize, sourceCropSize, targetX, 0, canvas.height, canvas.height);
    context.restore();
  }

  // The broadcast crowd layer sits over the saved 3D seats. A light club-colour
  // wash keeps the home end connected to the ground's identity without hiding
  // faces, clothing detail or the natural light and dark variation in the photo.
  if (homeColors) {
    context.save();
    context.globalCompositeOperation = "color";
    context.globalAlpha = 0.58;
    context.fillStyle = homeColors.primary;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.globalCompositeOperation = "source-over";
    context.globalAlpha = 0.32;
    context.fillStyle = homeColors.secondary;
    for (let flag = 0; flag < 9; flag += 1) {
      const variation = Math.sin((flag + 1) * (seed + 5.9)) * 0.5 + 0.5;
      const x = Math.round((flag + variation * 0.35) * canvas.width / 9);
      const y = Math.round(canvas.height * (0.44 + variation * 0.22));
      context.fillRect(x, y, Math.max(6, Math.round(canvas.width * 0.003)), Math.max(12, Math.round(canvas.height * 0.055)));
    }
    context.restore();
  }

  // Keep travelling support together in one end block rather than mixing
  // every visitor into the home crowd. A restrained colour wash keeps the
  // photographed people visible while giving the away section its own identity.
  if (awayColors) {
    const sectionWidth = Math.round(canvas.width * 0.12);
    const sectionX = Math.round(canvas.width * 0.42);
    context.save();
    context.globalCompositeOperation = "color";
    context.globalAlpha = 0.34;
    context.fillStyle = awayColors.primary;
    context.fillRect(sectionX, Math.round(canvas.height * 0.12), sectionWidth, Math.round(canvas.height * 0.82));
    context.globalCompositeOperation = "source-over";
    context.globalAlpha = 0.52;
    context.fillStyle = awayColors.secondary;
    for (let flag = 0; flag < 9; flag += 1) {
      const variation = Math.sin((flag + 1) * (seed + 7.3)) * 0.5 + 0.5;
      const x = sectionX + Math.round((flag + variation * 0.35) * sectionWidth / 9);
      const y = Math.round(canvas.height * (0.37 + variation * 0.36));
      context.fillRect(x, y, Math.max(5, Math.round(sectionWidth * 0.025)), Math.max(9, Math.round(canvas.height * 0.045)));
    }
    context.restore();
  }

  // Small occupancy cells avoid the conspicuously empty blocks that appeared
  // in wide sections of the stand at ordinary (70–85%) attendances.
  const columns = 40;
  const rows = 12;
  const cells = Array.from({ length: columns * rows }, (_, index) => {
    const value = Math.sin((index + 1) * (seed + 18.17)) * 43_758.5453;
    return { index, rank: value - Math.floor(value) };
  }).sort((left, right) => left.rank - right.rank);
  const emptyCount = Math.round((1 - THREE.MathUtils.clamp(attendance, 0.06, 1)) * cells.length);
  context.globalCompositeOperation = "destination-out";
  const cellWidth = canvas.width / columns;
  const cellHeight = canvas.height / rows;
  for (const { index } of cells.slice(0, emptyCount)) {
    const x = (index % columns) * cellWidth;
    const y = Math.floor(index / columns) * cellHeight;
    context.fillRect(x + 2, y + 2, cellWidth - 4, cellHeight - 4);
  }
  context.globalCompositeOperation = "source-over";

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function labelTexture(text: string, background: string, foreground = "#eef0d8") {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = foreground;
    ctx.font = "bold 66px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text.toUpperCase(), canvas.width / 2, canvas.height / 2, canvas.width - 48);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function standPlaqueTexture(name: string, detail: string, primary: string, accent: string, aspect = 3072 / 160) {
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = Math.max(96, Math.min(512, Math.round(canvas.width / Math.max(1, aspect))));
  const context = canvas.getContext("2d");
  if (context) {
    context.fillStyle = "#0b1820";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = primary;
    context.fillRect(0, 0, 30, canvas.height);
    context.fillRect(canvas.width - 30, 0, 30, canvas.height);
    context.fillStyle = accent;
    const h = canvas.height;
    context.fillRect(30, 0, canvas.width - 60, Math.max(3, h * .035));
    context.fillRect(30, h - Math.max(3, h * .035), canvas.width - 60, Math.max(3, h * .035));
    context.textAlign = "center";
    context.textBaseline = "middle";
    const title = name.toUpperCase();
    let titleSize = h * .49;
    context.font = `800 ${titleSize}px Arial, sans-serif`;
    const measured = context.measureText(title).width;
    if (measured > canvas.width - 120) titleSize *= (canvas.width - 120) / measured;
    context.font = `800 ${titleSize}px Arial, sans-serif`;
    context.fillStyle = "#f6f4e9";
    context.fillText(title, canvas.width / 2, h * .40);
    context.font = `700 ${h * .18}px Arial, sans-serif`;
    context.fillStyle = accent;
    context.fillText(detail.toUpperCase(), canvas.width / 2, h * .79, canvas.width - 120);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function standFasciaTexture(name: string, detail: string, primary: string, accent: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 160;
  const context = canvas.getContext("2d");
  if (context) {
    context.fillStyle = "#0b1820";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = primary;
    context.fillRect(0, 0, 20, canvas.height);
    context.fillRect(canvas.width - 20, 0, 20, canvas.height);
    context.fillStyle = accent;
    context.fillRect(20, 0, canvas.width - 40, 6);
    context.fillRect(20, canvas.height - 6, canvas.width - 40, 6);
    context.textAlign = "center";
    context.textBaseline = "middle";
    const titleSize = Math.max(48, Math.min(78, 1880 / Math.max(12, name.length * 0.64)));
    context.font = `800 ${titleSize}px Arial, sans-serif`;
    context.fillStyle = "#fff8e6";
    context.fillText(name.toUpperCase(), canvas.width / 2, 59, canvas.width - 96);
    context.font = "700 22px Arial, sans-serif";
    context.fillStyle = accent;
    context.fillText(detail.toUpperCase(), canvas.width / 2, 124, canvas.width - 96);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function buildMatchKitTexture(primary: string, secondary: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const context = canvas.getContext("2d");
  if (context) {
    context.fillStyle = primary;
    context.fillRect(0, 0, canvas.width, canvas.height);
    // UVs around the shirt map to the horizontal axis, so the bands form
    // proper vertical club stripes around the torso instead of painted bars.
    context.fillStyle = secondary;
    for (let stripe = 0; stripe < 8; stripe += 1) {
      if (stripe % 2 === 0) context.fillRect(stripe * 32, 0, 18, canvas.height);
    }
    context.fillStyle = "rgba(255,255,255,.12)";
    context.fillRect(0, 12, canvas.width, 7);
    context.fillRect(0, 237, canvas.width, 5);
    context.fillStyle = "rgba(4,12,18,.12)";
    for (let row = 0; row < 18; row += 1) context.fillRect(0, row * 15, canvas.width, 1);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

function playerNameTexture(name: string, teamColor = "#e8edf4") {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 112;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "rgba(6, 13, 20, 0.94)";
    ctx.beginPath();
    ctx.roundRect(5, 5, 502, 102, 22);
    ctx.fill();
    ctx.strokeStyle = teamColor;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = "#f5f7f4";
    ctx.font = "bold 52px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const words = name.trim().split(/\s+/);
    const label = words.length > 1 ? `${words[0][0]}. ${words.at(-1)}` : name;
    ctx.fillText(label, canvas.width / 2, canvas.height / 2, canvas.width - 36);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

const EMPTY_MATCH_PLAYERS: MatchSceneMarker[] = [];
const EMPTY_MATCH_ACTIONS: LiveMatchAction[] = [];

export default function StadiumScene({ landFocus, club, draft, selectedStand, onSelectStand, placementFacility, onPlaceFacility, mode = "facilities", matchViewpoint = "broadcast", matchMinute = 0, matchSpeed = 1, matchPlaying = false, matchBreak = null, matchPlayers = EMPTY_MATCH_PLAYERS, matchActions = EMPTY_MATCH_ACTIONS, crowdFill = 0.8, externalFacilitiesFallback = false, onSceneReady, onSceneUnavailable, zoomCommand }: Props) {
  const stageRef = useRef<HTMLDivElement>(null);
  const crestSourceRef = useRef<HTMLSpanElement>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraTargetRef = useRef<[number, number, number] | null>(null);
  const cameraPositionRef = useRef<[number, number, number] | null>(null);
  const viewLayoutSignature = `${club.id}:${draft.capacity}:${(draft.acquiredLand ?? []).slice().sort().join(",")}`;
  const cameraLayoutSignatureRef = useRef(viewLayoutSignature);
  cameraLayoutSignatureRef.current = viewLayoutSignature;
  // Open the facilities scene over the bowl so seat finishes and the pitch
  // are immediately visible. Campus remains available for the wider district.
  const [preset, setPreset] = useState<ViewPreset>(mode === "match" ? "Matchday" : "Aerial");
  const [zoomPercent, setZoomPercent] = useState(100);
  const [matchdayCrowd, setMatchdayCrowd] = useState(mode === "facilities");
  const [roofPosition, setRoofPosition] = useState<RetractableRoofPosition>("Closed");
  const retractableOwner = getRetractableRoofOwner(draft.standRoofs);
  const roofTargetRef = useRef(1);
  const updateRoofRef = useRef<() => void>(() => {});
  roofTargetRef.current = roofPosition === "Closed" ? 1 : 0;
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  useEffect(() => { if (webglUnavailable) onSceneUnavailable?.(); }, [webglUnavailable, onSceneUnavailable]);
  const renderedFrameRef = useRef(false);
  const [placementNotice, setPlacementNotice] = useState("");
  const selectedStandRef = useRef<StandSide | null>(selectedStand);
  const selectStandRef = useRef(onSelectStand);
  const placementFacilityRef = useRef<StadiumFacilityKey | null>(placementFacility);
  const placeFacilityRef = useRef(onPlaceFacility);
  const matchActionsRef = useRef(matchActions);
  const matchSpeedRef = useRef(matchSpeed);
  const matchPlayingRef = useRef(matchPlaying);
  const matchBreakRef = useRef(matchBreak);
  const onSceneReadyRef = useRef(onSceneReady);
  const breakStartedAtRef = useRef(0);
  const sequenceStartedAtRef = useRef(0);
  const latestMatchSimulationRef = useRef<LiveSimulationState | null>(null);
  const playbackClockRef = useRef<LiveSimulationPlaybackClock | null>(null);
  const selectionIndicatorsRef = useRef<Partial<Record<StandSide, THREE.Object3D>>>({});
  const invalidateSceneRef = useRef<() => void>(() => {});
  selectedStandRef.current = selectedStand;
  selectStandRef.current = onSelectStand;
  placementFacilityRef.current = placementFacility;
  placeFacilityRef.current = onPlaceFacility;
  matchActionsRef.current = matchActions;
  matchSpeedRef.current = matchSpeed;
  matchPlayingRef.current = matchPlaying;
  matchBreakRef.current = matchBreak;
  onSceneReadyRef.current = onSceneReady;

  useEffect(() => {
    breakStartedAtRef.current = matchBreak ? performance.now() : 0;
  }, [matchBreak]);

  useEffect(() => {
    sequenceStartedAtRef.current = performance.now();
  }, [matchActions, matchMinute]);

  useEffect(() => {
    if (sceneReady || webglUnavailable) return;
    const fallbackTimer = window.setTimeout(() => {
      if (!renderedFrameRef.current) setWebglUnavailable(true);
    }, 7000);
    return () => window.clearTimeout(fallbackTimer);
  }, [matchdayCrowd, mode, preset, sceneReady, webglUnavailable]);

  useEffect(() => {
    selectionIndicatorsRef.current = {};
    const host = stageRef.current;
    if (!host) return;
    setWebglUnavailable(false);
    setSceneReady(false);
    onSceneReadyRef.current?.(false);
    renderedFrameRef.current = false;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
    } catch {
      setWebglUnavailable(true);
      return;
    }
    const scene = new THREE.Scene();
    const sceneCameraSignature = viewLayoutSignature;
    const showPhotographicCrowd = mode === "match" || (mode === "facilities" && matchdayCrowd);
    const skyTexture = buildStadiumSkyTexture(mode === "match");
    const horizonColor = mode === "match" ? "#b9d4e4" : "#c5d8dc";
    scene.background = skyTexture ?? new THREE.Color(horizonColor);
    // Let roofs, glass suites and metal cladding pick up the same sky that is
    // visible over the saved bowl. Without an environment map those surfaces
    // stay uniformly matte and the stadium reads as a low-detail model.
    if (skyTexture) scene.environment = skyTexture;
    scene.fog = new THREE.Fog(horizonColor, 390, 900);
    // A moderate broadcast lens preserves the saved stadium's proportions and
    // avoids putting the camera inside nearby stands on smaller grounds.
    const camera = new THREE.PerspectiveCamera(mode === "match" ? 48 : 42, 1, 0.1, 1800);
    let matchCameraTargetY = 6;
    let matchCameraMinDistance = 78;
    let matchCameraMaxDistance = 430;
    const acquiredLand = draft.acquiredLand ?? [];
    const initialGroundScale = Math.sqrt(THREE.MathUtils.clamp(draft.capacity / 24_600, 0.42, 1.8));
    const campusExpansionScale = mode === "facilities" && acquiredLand.length ? 1.5 : 1;
    const initialCameraScale = (mode === "match" ? 0.74 + initialGroundScale * 0.12 : 0.72 + initialGroundScale * 0.28) * campusExpansionScale;
    const viewCameraScale = initialCameraScale * (mode === "facilities" && preset === "Aerial" ? 1.08 : mode === "facilities" && preset === "Broadcast" ? 0.85 : 1);
    const initialCameraPosition = mode === "match"
      ? CAMERA.Matchday.map((coordinate) => coordinate * initialCameraScale) as [number, number, number]
      : cameraPositionRef.current ?? (preset === "Stand view" ? CAMERA[preset] : (preset === "Aerial" ? facilitiesAerialCamera(draft) : preset === "Pitch" ? stadiumFacilitiesCamera(getMainStadiumStand(draft.standTiers, draft.tiers), "Pitch") : CAMERA[preset]).map((coordinate) => coordinate * viewCameraScale) as [number, number, number]);
    camera.position.set(...initialCameraPosition);
    if (mode === "facilities" && preset === "Stand view") camera.lookAt(0, 3, -12);
    else camera.lookAt(0, 6, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 760 ? 1.35 : 2));
    renderer.setSize(Math.max(host.clientWidth, 1), Math.max(host.clientHeight, 1));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = mode === "match" ? 1.12 : 1.02;
    renderer.domElement.className = "stadium-webgl-canvas";
    renderer.domElement.setAttribute("aria-label", mode === "match"
      ? `${club.stadium.name} live broadcast view with players, match officials and team technical areas. Use the zoom controls to zoom.`
      : `${club.stadium.name} interactive 3D preview. Drag to orbit and use the zoom controls to zoom.`);
    host.prepend(renderer.domElement);
    let matchTagElements = new Map<string, HTMLElement>();
    const matchColors = new Map(matchPlayers.map((marker) => [marker.id, marker.color]));
    const matchBallElement = mode === "match" ? host.querySelector<HTMLElement>("[data-match-ball]") : null;
    const refreshMatchTagElements = () => {
      if (mode !== "match") return;
      const currentTags = [...host.querySelectorAll<HTMLElement>("[data-match-player-id]")];
      const nextTags = new Map(currentTags.flatMap((tag) => tag.dataset.matchPlayerId ? [[tag.dataset.matchPlayerId, tag] as const] : []));
      const unchanged = matchTagElements.size === nextTags.size && [...nextTags].every(([id, tag]) => matchTagElements.get(id) === tag);
      if (unchanged) return;
      matchTagElements = nextTags;
    };
    let sceneDisposed = false;
    let invalidateScene = () => {};
    const crowdBankTargets: { mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>; side: StandSide; tier: number; span: number; bankHeight: number }[] = [];
    const crowdBankTextures: THREE.CanvasTexture[] = [];
    const awaySupporters = matchPlayers.find((player) => player.team === "away");
    const homeCrowdColors = showPhotographicCrowd ? { primary: club.colors[0], secondary: club.colors[1] } : undefined;
    const awayTeamId = awaySupporters?.clubId;
    const crowdBankTexture = showPhotographicCrowd ? new THREE.TextureLoader().load("/scenes/stadium-crowd-photographic-v2.png", (loadedTexture) => {
      if (sceneDisposed) {
        loadedTexture.dispose();
        return;
      }
      loadedTexture.colorSpace = THREE.SRGBColorSpace;
      loadedTexture.wrapS = THREE.RepeatWrapping;
      loadedTexture.wrapT = THREE.ClampToEdgeWrapping;
      loadedTexture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
      for (const target of crowdBankTargets) {
        const sideIndex = (["north", "east", "south", "west"] as const).indexOf(target.side);
        // Keep the live bowl visually lively at modest attendances while still
        // showing real gaps when the ground is genuinely far from full.
        const visibleAttendance = mode === "match" ? Math.max(crowdFill, 0.82) : crowdFill;
        const awayColors = mode === "match" && target.side === "north" && target.tier === 0 && awaySupporters
          ? { primary: awaySupporters.color, secondary: awaySupporters.secondaryColor ?? awaySupporters.color }
          : undefined;
        const texture = buildCrowdOccupancyTexture(loadedTexture.image, visibleAttendance, sideIndex * 37 + target.tier * 19 + 11, awayColors, homeCrowdColors);
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.ClampToEdgeWrapping;
        texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
        const atlasAspect = texture.image.width / Math.max(1, texture.image.height);
        texture.repeat.set(Math.max(1, (target.span - 2) / target.bankHeight / atlasAspect), 1);
        texture.needsUpdate = true;
        crowdBankTextures.push(texture);
        target.mesh.material.map = texture;
        target.mesh.material.color.set("#ffffff");
        target.mesh.material.transparent = true;
        target.mesh.material.depthWrite = false;
        target.mesh.material.alphaTest = 0.025;
        target.mesh.material.needsUpdate = true;
      }
      invalidateScene();
    }) : null;

    const materials = new Map<string, THREE.MeshStandardMaterial>();
    const matchKitMaterials = new Map<string, THREE.MeshStandardMaterial>();
    const roofPanelTextures = new Map<string, THREE.CanvasTexture>();
    const getRoofPanelTexture = (roofType: string) => {
      const existing = roofPanelTextures.get(roofType);
      if (existing) return existing;
      const texture = buildRoofPanelTexture(roofType);
      roofPanelTextures.set(roofType, texture);
      return texture;
    };
    const material = (color: string, roughness = 0.8, metalness = 0.05) => {
      const key = `${color}:${roughness}:${metalness}`;
      const cached = materials.get(key);
      if (cached) return cached;
      const created = new THREE.MeshStandardMaterial({ color, roughness, metalness });
      materials.set(key, created);
      return created;
    };
    const forecourtConcrete = new THREE.MeshStandardMaterial({ map: buildForecourtTexture("concrete"), roughness: 0.98, metalness: 0 });
    const forecourtAsphalt = new THREE.MeshStandardMaterial({ map: buildForecourtTexture("asphalt"), roughness: 0.99, metalness: 0 });
    const matchKitMaterial = (primary: string, secondary: string) => {
      const key = `${primary}:${secondary}`;
      const cached = matchKitMaterials.get(key);
      if (cached) return cached;
      const created = new THREE.MeshStandardMaterial({ color: "#ffffff", map: buildMatchKitTexture(primary, secondary), roughness: 0.72, metalness: 0.005 });
      matchKitMaterials.set(key, created);
      return created;
    };
    const addBox = (w: number, h: number, d: number, x: number, y: number, z: number, color: string | THREE.Material, parent: THREE.Object3D = scene, roughness = 0.82) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof color === "string" ? material(color, roughness) : color);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };
    const addPlane = (w: number, h: number, x: number, y: number, z: number, color: string, parent: THREE.Object3D = scene) => {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material(color));
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(x, y, z);
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };
    const addLabel = (text: string, x: number, y: number, z: number, width: number, height: number, background: string, rotateY = 0, parent: THREE.Object3D = scene) => {
      const map = labelTexture(text, background);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, toneMapped: false }));
      sign.position.set(x, y, z);
      sign.rotation.y = rotateY;
      parent.add(sign);
      return sign;
    };
    const beam = (from: THREE.Vector3, to: THREE.Vector3, thickness: number, color: string, parent: THREE.Object3D = scene) => {
      const direction = new THREE.Vector3().subVectors(to, from);
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(thickness * 0.58, thickness, direction.length(), 7), material(color, 0.43, 0.55));
      mesh.position.copy(from).add(to).multiplyScalar(0.5);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
      mesh.castShadow = true;
      parent.add(mesh);
      return mesh;
    };

    scene.add(new THREE.HemisphereLight("#e9f4f2", "#536457", mode === "match" ? 1.58 : 1.45));
    const keyLight = new THREE.DirectionalLight("#fff1d7", mode === "match" ? 2.4 : 2.15);
    keyLight.position.set(-145, 205, 108);
    keyLight.castShadow = true;
    const shadowResolution = window.innerWidth < 760 ? 1024 : 2048;
    keyLight.shadow.mapSize.set(shadowResolution, shadowResolution);
    keyLight.shadow.radius = 3.2;
    keyLight.shadow.bias = -0.00012;
    keyLight.shadow.normalBias = 0.035;
    keyLight.shadow.camera.left = -190;
    keyLight.shadow.camera.right = 190;
    keyLight.shadow.camera.top = 190;
    keyLight.shadow.camera.bottom = -190;
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight("#c0ddd7", mode === "match" ? 0.78 : 0.62);
    fillLight.position.set(130, 85, -145);
    scene.add(fillLight);

    const tiers = Object.fromEntries((["north", "east", "south", "west"] as StandSide[]).map(side =>
      [side, Math.max(1, Math.min(getStandMaxTiers(draft.standDesigns[side]), draft.standTiers[side]))])) as typeof draft.standTiers;
    const compactGround = draft.capacity <= 10_000;
    const groundScale = Math.sqrt(THREE.MathUtils.clamp(draft.capacity / 24_600, 0.42, 1.8));
    const contextScale = THREE.MathUtils.clamp(0.66 + groundScale * 0.34, 0.84, 1.18);
    const rows = draft.capacity <= 10_000 ? 6 : draft.capacity <= 16_000 ? 7 : draft.capacity >= 45_000 ? 13 : draft.capacity >= 30_000 ? 11 : 9;
    const rowRun = draft.capacity <= 10_000 ? 0.92 : draft.capacity <= 16_000 ? 0.99 : 1.05;
    const rowRise = draft.capacity <= 10_000 ? 0.42 : draft.capacity <= 16_000 ? 0.45 : draft.capacity >= 30_000 ? 0.5 : 0.48;
    const tierRun = rows * rowRun + (compactGround ? 2.5 : draft.capacity >= 30_000 ? 4.5 : 3.8);
    const tierRise = rows * rowRise + (compactGround ? 3.1 : draft.capacity <= 16_000 ? 3.8 : draft.capacity >= 30_000 ? 4.8 : 4.2);
    const defaultStandRows = rows;
    const { x: siteInnerX, z: siteInnerZ } = getStadiumSiteDimensions(draft.capacity, tiers, draft.standDesigns);
    const matchFrameForAspect = (viewportAspect: number) => getStadiumBroadcastFrame({
      // Frame the saved stadium from a main-stand broadcast position. The
      // match camera favors a readable pitch and close seating bowl over the
      // wider campus footprint.
      innerWidth: siteInnerX,
      innerDepth: siteInnerZ,
      maxStandHeight: Math.max(...Object.values(tiers)) * tierRise + 11,
      viewportAspect,
      verticalFovDegrees: camera.fov,
      viewpoint: matchViewpoint,
    });
    if (mode === "match") {
      // Frame the same saved stands, roof and surrounding bowl as Club Facilities
      // from a main-stand broadcast position; only the camera changes.
      const frame = matchFrameForAspect(host.clientWidth / Math.max(host.clientHeight, 1));
      matchCameraTargetY = frame.targetY;
      matchCameraMinDistance = frame.minDistance;
      matchCameraMaxDistance = frame.maxDistance;
      camera.position.set(...frame.position);
      camera.lookAt(0, matchCameraTargetY, 0);
    }
    const expandedWidth = acquiredLand.some((side) => side === "east" || side === "west");
    const expandedDepth = acquiredLand.some((side) => side === "north" || side === "south");
    const campusWidth = Math.max(440, (siteInnerX + (expandedWidth ? 710 : 190)) * 2);
    const campusDepth = Math.max(380, (siteInnerZ + (expandedDepth ? 710 : 165)) * 2);
    const hardscapeWidth = (siteInnerX + 31) * 2;
    const hardscapeDepth = (siteInnerZ + 31) * 2;
    if (mode === "match") {
      // Keep the playing ground on its familiar turf, but leave the parking
      // apron, campus ring and distant club land to the Facilities view.
      addPlane(Math.max(250, siteInnerX * 2 + 70), Math.max(210, siteInnerZ * 2 + 70), 0, -0.62, 0, "#4f9140");
    } else {
      addPlane(3200, 3200, 0, -0.85, 0, "#64874f");
      addPlane(campusWidth, campusDepth, 0, -0.62, 0, "#5d9b3f");
      addPlane(hardscapeWidth, hardscapeDepth, 0, -0.47, 0, "#c3a475");
      addPlane(Math.max(150, hardscapeWidth - 9), Math.max(128, hardscapeDepth - 9), 0, -0.36, 0, "#73b74e");
    }
    const roadLevel = draft.siteRoadLevel ?? 0;
    if (mode !== "match") {
      // A rectangular pedestrian forecourt connects the entrances to separate
      // local streets. There is no continuous carriageway around the ground.
      const plaza = new THREE.Mesh(new THREE.PlaneGeometry((siteInnerX + 24) * 2, (siteInnerZ + 24) * 2), forecourtConcrete);
      plaza.rotation.x = -Math.PI / 2;
      plaza.position.y = -0.18;
      plaza.receiveShadow = true;
      scene.add(plaza);
      addStadiumForecourt(scene, club.id, siteInnerX, siteInnerZ, club.colors[1]);
      for (const street of getStadiumApproachStreets(siteInnerX, siteInnerZ)) {
        const horizontal = street.width > street.depth;
        const length = horizontal ? street.width : street.depth;
        addBox(street.width, .12, street.depth, street.x, -.11, street.z, forecourtAsphalt, scene, .98);
        for (const edge of [-1, 1]) {
          addBox(horizontal ? length : .3, .08, horizontal ? .3 : length,
            street.x + (horizontal ? 0 : edge * 6.8), -.04,
            street.z + (horizontal ? edge * 6.8 : 0), forecourtConcrete, scene, .98);
        }
        if (roadLevel >= 2) for (let dash = 0; dash < 7; dash++) {
          const offset = -length / 2 + 7 + dash * 10;
          addBox(horizontal ? 3.8 : .18, .025, horizontal ? .18 : 3.8,
            street.x + (horizontal ? offset : 0), -.035,
            street.z + (horizontal ? 0 : offset), "#d5d2be", scene, .9);
        }
      }
    }
    const groundObjectsStart = scene.children.length;
    const pitchTexture = buildPitchTexture(draft);
    const matchPitchGlow = mode === "match" ? "#285b25" : "#000000";
    const pitch = new THREE.Mesh(new THREE.PlaneGeometry(105, 68), new THREE.MeshStandardMaterial({
      map: pitchTexture,
      roughness: 0.94,
      metalness: draft.pitchSurface === "Hybrid 5G" ? 0.03 : 0,
      emissive: matchPitchGlow,
      emissiveIntensity: mode === "match" ? 0.16 : 0,
    }));
    pitch.rotation.x = -Math.PI / 2;
    pitch.position.set(0, 0.22, 0);
    pitch.receiveShadow = true;
    scene.add(pitch);
    // Drainage and heating are buried; their status belongs in Ground Inspection.
    const goalMaterial = material("#ececdd", 0.42, 0.08);
    for (const end of [-1, 1]) {
      const goalX = end * 52.75;
      const posts = [-3.66, 3.66].map((z) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.44, 10), goalMaterial);
        post.position.set(goalX, 1.45, z);
        scene.add(post);
        return post;
      });
      const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 7.32, 10), goalMaterial);
      crossbar.rotation.x = Math.PI / 2;
      crossbar.position.set(goalX, 2.67, 0);
      scene.add(crossbar);
      // A goal is an open frame with a sloped, tensioned net, not a pale box.
      // Build the back, roof and two sides from fine cords so the posts and
      // net remain legible against the crowd from the broadcast camera.
      const backX = goalX + end * 2.35;
      const backWidth = 6.5;
      const backPosts = [-backWidth / 2, backWidth / 2].map((z) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 2.34, 7), goalMaterial);
        post.position.set(backX, 1.38, z);
        scene.add(post);
        return post;
      });
      beam(new THREE.Vector3(goalX, 2.67, -3.66), new THREE.Vector3(backX, 2.44, -backWidth / 2), 0.055, "#d9ddd0");
      beam(new THREE.Vector3(goalX, 2.67, 3.66), new THREE.Vector3(backX, 2.44, backWidth / 2), 0.055, "#d9ddd0");
      beam(new THREE.Vector3(backX, 2.44, -backWidth / 2), new THREE.Vector3(backX, 2.44, backWidth / 2), 0.045, "#d9ddd0");
      beam(new THREE.Vector3(backX, 0.22, -backWidth / 2), new THREE.Vector3(backX, 0.22, backWidth / 2), 0.04, "#c8cec2");
      const netCoordinates: number[] = [];
      const addNetSegment = (a: [number, number, number], b: [number, number, number]) => netCoordinates.push(...a, ...b);
      const netRows = 7;
      const netColumns = 10;
      // Back plane: horizontal and vertical cords.
      for (let row = 0; row <= netRows; row += 1) {
        const y = 0.24 + row * (2.2 / netRows);
        addNetSegment([backX, y, -backWidth / 2], [backX, y, backWidth / 2]);
      }
      for (let column = 0; column <= netColumns; column += 1) {
        const z = -backWidth / 2 + column * (backWidth / netColumns);
        addNetSegment([backX, 0.24, z], [backX, 2.44, z]);
      }
      // Roof net and side panels curve gently back from the crossbar.
      for (let column = 0; column <= netColumns; column += 1) {
        const ratio = column / netColumns;
        const frontZ = -3.66 + ratio * 7.32;
        const rearZ = -backWidth / 2 + ratio * backWidth;
        addNetSegment([goalX, 2.64, frontZ], [backX, 2.43, rearZ]);
        for (const side of [-1, 1] as const) {
          const sideZ = side * THREE.MathUtils.lerp(3.66, backWidth / 2, ratio);
          addNetSegment([goalX, 0.24 + ratio * 2.4, side * 3.66], [backX, 0.24 + ratio * 2.2, sideZ]);
        }
      }
      for (let row = 0; row <= netRows; row += 1) {
        const ratio = row / netRows;
        const y = 0.24 + ratio * 2.4;
        const rearY = 0.24 + ratio * 2.2;
        for (const side of [-1, 1] as const) {
          addNetSegment([goalX, y, side * 3.66], [backX, rearY, side * backWidth / 2]);
        }
      }
      const netGeometry = new THREE.BufferGeometry();
      netGeometry.setAttribute("position", new THREE.Float32BufferAttribute(netCoordinates, 3));
      const net = new THREE.LineSegments(netGeometry, new THREE.LineBasicMaterial({ color: "#e8e9dc", transparent: true, opacity: 0.62, depthWrite: false }));
      net.renderOrder = 3;
      scene.add(net);
      for (const post of posts) post.castShadow = true;
      for (const post of backPosts) post.castShadow = true;
    }

    addStadiumMatchdayDetails(scene, club.colors[0] ?? "#315c49", club.colors[1] ?? "#d9e993");

    const movingPlayers: { group: THREE.Group; torso: THREE.Group; ring: THREE.Mesh<THREE.CylinderGeometry, THREE.MeshStandardMaterial>; arms: THREE.Group[]; elbows: THREE.Group[]; legs: THREE.Group[]; knees: THREE.Group[]; feet: THREE.Group[]; x: number; z: number; phase: number; id: string; clubId: string; position: Position; attacksRight: boolean; role?: string; formationRole?: string; instruction?: MatchSceneMarker["instruction"]; markPlayerId?: string; forceFoot?: "Either" | "Left" | "Right"; pressTargetIds?: string[]; pace?: number; stamina?: number; condition?: number; style?: MatchSceneMarker["style"]; mentality?: MatchSceneMarker["mentality"]; pressingIntensity?: number; defensiveLine?: number; passingTempo?: number; tacticalPhasePlan?: TacticalPhasePlan; attackingWidth?: number; defensiveCompactness?: number }[] = [];
    if (mode === "match") {
      const markerBaseGeometry = new THREE.CylinderGeometry(1.02, 1.12, 0.13, 32);
      const markerDiscGeometry = new THREE.CylinderGeometry(0.94, 0.94, 0.12, 32);
      const playerBodyGeometry = new THREE.LatheGeometry([
        new THREE.Vector2(0.23, 0), new THREE.Vector2(0.29, 0.1), new THREE.Vector2(0.27, 0.3),
        new THREE.Vector2(0.31, 0.53), new THREE.Vector2(0.38, 0.72), new THREE.Vector2(0.35, 0.8),
        new THREE.Vector2(0.25, 0.84),
      ], 24);
      const playerShortsGeometry = new THREE.CylinderGeometry(0.29, 0.3, 0.32, 14);
      const playerSleeveGeometry = new THREE.CylinderGeometry(0.095, 0.12, 0.34, 12);
      const playerForearmGeometry = new THREE.CylinderGeometry(0.072, 0.09, 0.3, 12);
      const playerThighGeometry = new THREE.CylinderGeometry(0.12, 0.105, 0.39, 12);
      const playerShinGeometry = new THREE.CylinderGeometry(0.085, 0.105, 0.42, 12);
      const playerSockCuffGeometry = new THREE.CylinderGeometry(0.098, 0.098, 0.09, 12);
      const playerSleeveCuffGeometry = new THREE.CylinderGeometry(0.104, 0.124, 0.075, 12);
      const playerNeckGeometry = new THREE.CylinderGeometry(0.075, 0.09, 0.15, 8);
      const playerHeadGeometry = new THREE.SphereGeometry(0.17, 18, 14);
      const playerHairGeometry = new THREE.SphereGeometry(0.155, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.48);
      const playerCollarGeometry = new THREE.TorusGeometry(0.148, 0.026, 8, 20);
      const playerBootGeometry = new THREE.BoxGeometry(0.17, 0.09, 0.3);
      const markerEdgeMaterial = new THREE.MeshStandardMaterial({ color: "#f6f4e9", roughness: 0.38, metalness: 0.02 });
      const hairPalette = ["#211d1c", "#30231c", "#4b3224", "#73513b", "#a0794c", "#4a3830", "#171a1c", "#815e48"];
      const bootMaterial = material("#18212a", 0.56, 0.02);
      const skinPalette = ["#f0c9a9", "#dfad88", "#ca916d", "#ad7254", "#89583f", "#704632", "#e7b996", "#b98264", "#965f49", "#d29a79", "#f2d2b5", "#5e3b2c"];
      for (const [index, marker] of matchPlayers.entries()) {
        const player = new THREE.Group();
        // Anchor the rig to the pitch. The shoes finish at turf level; body
        // motion is articulated around joints instead of moving a floating root.
        player.position.set(marker.x, 0.21, marker.z);
        player.rotation.y = marker.attacksRight ? Math.PI / 2 : -Math.PI / 2;
        player.userData.baseX = marker.x;
        player.userData.baseZ = marker.z;
        const kit = matchKitMaterial(marker.color, marker.secondaryColor ?? "#f2eddd");
        const shortsColor = new THREE.Color(marker.color).multiplyScalar(0.56).getStyle();
        const shorts = material(shortsColor, 0.7, 0.01);
        const socks = material(new THREE.Color(marker.color).lerp(new THREE.Color("#f4f0df"), 0.24).getStyle(), 0.66, 0.01);
        const identitySeed = [...marker.id].reduce((seed, character) => (Math.imul(seed, 33) + character.charCodeAt(0)) | 0, 5381);
        const skinIndex = Math.abs(identitySeed + index * 17) % skinPalette.length;
        const skin = material(skinPalette[skinIndex], 0.78, 0);
        const hairMaterial = material(hairPalette[Math.abs(identitySeed + index * 11) % hairPalette.length], 0.84, 0);
        const shadow = new THREE.Mesh(new THREE.CircleGeometry(1.32, 28), new THREE.MeshBasicMaterial({ color: "#061018", transparent: true, opacity: 0.42, depthWrite: false }));
        shadow.rotation.x = -Math.PI / 2;
        shadow.position.y = 0.014;
        shadow.scale.set(0.42, 0.25, 1);
        player.add(shadow);
        const ring = new THREE.Mesh(markerBaseGeometry, markerEdgeMaterial.clone());
        ring.position.y = -0.08;
        ring.visible = false;
        const disc = new THREE.Mesh(markerDiscGeometry, kit);
        disc.position.y = 0.01;
        disc.visible = false;
        disc.castShadow = true;
        player.add(disc);
        player.add(ring);

        const torso = new THREE.Group();
        torso.position.y = 0.84;
        const shirt = new THREE.Mesh(playerBodyGeometry, kit);
        shirt.castShadow = true;
        torso.add(shirt);
        const collar = new THREE.Mesh(playerCollarGeometry, material(marker.secondaryColor ?? "#f2eddd", 0.74, 0.01));
        collar.rotation.x = Math.PI / 2;
        collar.position.set(0, 0.785, 0.005);
        collar.castShadow = true;
        torso.add(collar);
        player.add(torso);
        const shortsMesh = new THREE.Mesh(playerShortsGeometry, shorts);
        shortsMesh.position.y = 0.76;
        shortsMesh.castShadow = true;
        player.add(shortsMesh);
        const neck = new THREE.Mesh(playerNeckGeometry, skin);
        neck.position.y = 1.75;
        player.add(neck);
        const head = new THREE.Mesh(playerHeadGeometry, skin);
        head.position.set(0, 1.94, 0.012);
        head.castShadow = true;
        player.add(head);
        const hair = new THREE.Mesh(playerHairGeometry, hairMaterial);
        hair.position.set(0, 1.99, -0.018);
        const hairStyle = Math.abs(identitySeed + index * 7) % 4;
        hair.scale.set(hairStyle === 1 ? 0.92 : hairStyle === 2 ? 1.08 : 1, hairStyle === 3 ? 0.58 : hairStyle === 2 ? 0.9 : 0.72, hairStyle === 1 ? 0.9 : 1);
        player.add(hair);
        const arms: THREE.Group[] = [];
        const elbows: THREE.Group[] = [];
        const legs: THREE.Group[] = [];
        const knees: THREE.Group[] = [];
        const feet: THREE.Group[] = [];
        for (const side of [-1, 1]) {
          const arm = new THREE.Group();
          arm.position.set(side * 0.35, 0.65, 0);
          const sleeve = new THREE.Mesh(playerSleeveGeometry, kit);
          sleeve.position.y = -0.16;
          sleeve.castShadow = true;
          arm.add(sleeve);
          const sleeveCuff = new THREE.Mesh(playerSleeveCuffGeometry, material(marker.secondaryColor ?? "#f2eddd", 0.7, 0.01));
          sleeveCuff.position.y = -0.31;
          arm.add(sleeveCuff);
          const elbow = new THREE.Group();
          elbow.position.y = -0.32;
          const forearm = new THREE.Mesh(playerForearmGeometry, skin);
          forearm.position.y = -0.15;
          forearm.castShadow = true;
          elbow.add(forearm);
          const hand = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), skin);
          hand.position.y = -0.32;
          elbow.add(hand);
          arm.add(elbow);
          torso.add(arm);
          arms.push(arm);
          elbows.push(elbow);

          const leg = new THREE.Group();
          leg.position.set(side * 0.15, 0.87, 0);
          const thigh = new THREE.Mesh(playerThighGeometry, shorts);
          thigh.position.y = -0.195;
          thigh.castShadow = true;
          leg.add(thigh);
          const knee = new THREE.Group();
          knee.position.y = -0.39;
          const shin = new THREE.Mesh(playerShinGeometry, socks);
          shin.position.y = -0.21;
          shin.castShadow = true;
          knee.add(shin);
          const cuff = new THREE.Mesh(playerSockCuffGeometry, material("#f3efe2", 0.7, 0));
          cuff.position.y = -0.055;
          knee.add(cuff);
          const foot = new THREE.Group();
          foot.position.y = -0.39;
          const boot = new THREE.Mesh(playerBootGeometry, bootMaterial);
          boot.position.set(0, -0.035, 0.11);
          boot.castShadow = true;
          foot.add(boot);
          knee.add(foot);
          leg.add(knee);
          player.add(leg);
          legs.push(leg);
          knees.push(knee);
          feet.push(foot);
        }
        player.scale.setScalar(0.9);
        scene.add(player);
        movingPlayers.push({ group: player, torso, ring, arms, elbows, legs, knees, feet, x: marker.x, z: marker.z, phase: index * 1.73, id: marker.id, clubId: marker.clubId, position: marker.position, attacksRight: marker.attacksRight, role: marker.role, formationRole: marker.formationRole, instruction: marker.instruction, markPlayerId: marker.markPlayerId, forceFoot: marker.forceFoot, pressTargetIds: marker.pressTargetIds, pace: marker.pace, stamina: marker.stamina, condition: marker.condition, style: marker.style, mentality: marker.mentality, pressingIntensity: marker.pressingIntensity, defensiveLine: marker.defensiveLine, passingTempo: marker.passingTempo, tacticalPhasePlan: marker.tacticalPhasePlan, attackingWidth: marker.attackingWidth, defensiveCompactness: marker.defensiveCompactness });
      }
    }
    const matchBall = mode === "match" ? new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 14), new THREE.MeshStandardMaterial({ color: "#fffdf2", emissive: "#8f997b", emissiveIntensity: 0.16, roughness: 0.4, metalness: 0.01 })) : null;
    if (matchBall) {
      matchBall.position.set(0, 0.34, 0);
      matchBall.castShadow = true;
      scene.add(matchBall);
    }
    const simulationPlayers: LiveSimulationPlayer[] = movingPlayers.map((player) => ({
      id: player.id,
      clubId: player.clubId,
      position: player.position,
      attacksRight: player.attacksRight,
      baseX: player.x,
      baseZ: player.z,
      phase: player.phase,
      role: player.role,
      formationRole: player.formationRole,
      instruction: player.instruction,
      markPlayerId: player.markPlayerId,
      forceFoot: player.forceFoot,
      pressTargetIds: player.pressTargetIds,
      pace: player.pace,
      stamina: player.stamina,
      condition: player.condition,
      style: player.style,
      mentality: player.mentality,
      pressingIntensity: player.pressingIntensity,
      defensiveLine: player.defensiveLine,
      passingTempo: player.passingTempo,
      tacticalPhasePlan: player.tacticalPhasePlan,
      attackingWidth: player.attackingWidth,
      defensiveCompactness: player.defensiveCompactness,
    }));
    const firstMatchAction = matchActionsRef.current[0];
    let simulationSequenceStart = sequenceStartedAtRef.current;
    let simulationActionSignature = getLiveActionSignature(matchActionsRef.current);
    const initialPlaybackClock = resumeLiveSimulationPlaybackClock(playbackClockRef.current, simulationActionSignature);
    playbackClockRef.current = initialPlaybackClock;
    let simulationElapsed = initialPlaybackClock.elapsed;
    let simulationRemainder = initialPlaybackClock.remainder;
    const previousMatchSimulation = latestMatchSimulationRef.current ?? undefined;
    const startsWithRestart = firstMatchAction?.isPenalty === true || firstMatchAction?.type === "kickoff" || firstMatchAction?.type === "corner" || firstMatchAction?.type === "throw-in" || firstMatchAction?.type === "free-kick";
    let liveSimulation = createLiveSimulationState(simulationPlayers, firstMatchAction ? { x: firstMatchAction.x, y: firstMatchAction.y } : undefined, previousMatchSimulation, startsWithRestart);
    latestMatchSimulationRef.current = liveSimulation;
    let previousLiveSimulation: LiveSimulationState = liveSimulation;

    // The same compact dimensions carry through to the corners and upper decks.
    const chairShape = new THREE.Shape();
    chairShape.moveTo(-0.4, 0); chairShape.lineTo(0.4, 0); chairShape.lineTo(0.4, 0.12); chairShape.lineTo(0.31, 0.17); chairShape.lineTo(0.34, 0.4); chairShape.quadraticCurveTo(0.3, 0.52, 0, 0.52); chairShape.quadraticCurveTo(-0.3, 0.52, -0.34, 0.4); chairShape.lineTo(-0.31, 0.17); chairShape.lineTo(-0.4, 0.12); chairShape.closePath();
    const seatGeometry = new THREE.ExtrudeGeometry(chairShape, { depth: 0.1, bevelEnabled: true, bevelSegments: 1, bevelSize: 0.015, bevelThickness: 0.015 });
    seatGeometry.translate(0, 0, -0.05);
    const seatMaterial = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.54, metalness: 0.005, emissive: "#111111", emissiveIntensity: 0.025 });
    const cornerPrimary = new THREE.Color(club.colors[0]);
    const cornerAccent = new THREE.Color(club.colors[1]);
    const cornerPrimaryHsl = cornerPrimary.getHSL({ h: 0, s: 0, l: 0 });
    const cornerAccentHsl = cornerAccent.getHSL({ h: 0, s: 0, l: 0 });
    const clubColorSeed = club.id.split("").reduce((total, letter) => total + letter.charCodeAt(0), 0);
    const stadiumClubHue = cornerPrimaryHsl.s > 0.24 ? cornerPrimaryHsl.h : cornerAccentHsl.s > 0.24 ? cornerAccentHsl.h : (clubColorSeed % 360) / 360;
    const cornerClubPrimary = new THREE.Color().setHSL(stadiumClubHue, Math.max(0.78, cornerPrimaryHsl.s), THREE.MathUtils.clamp(cornerPrimaryHsl.l, 0.4, 0.58));
    // Exposed terraces need a visible club palette too; smaller grounds have
    // no individual seats and previously rendered their rake as grey slabs.
    // Open-terrace rows are concrete structure; only actual seat units carry
    // the home colours, which prevents a red or blue club tinting the whole bowl.
    const terrace = material("#79766b", 0.86, 0.02);
    // Keep concourses readable as glazed architecture, but make the glass read
    // as a real tinted surface instead of an open frame through the whole bowl.
    // Keep glazing reflective and readable, but make the bowl feel enclosed:
    // the previous tint left too much of the seating structure visually open.
    const glass = new THREE.MeshPhysicalMaterial({ color: "#789397", roughness: 0.34, metalness: 0.16, transparent: true, opacity: 0.94, side: THREE.DoubleSide, clearcoat: 0.42, clearcoatRoughness: 0.3 });
    const mainStand = getMainStadiumStand(draft.standTiers, draft.tiers);
    let stopCrestLoad: (() => void) | undefined;
    const crestSurface = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0 }));
    const crestSvg = crestSourceRef.current?.querySelector("svg");
    if (mode === "facilities" && crestSvg) {
      stopCrestLoad = loadEntranceSign(crestSvg, texture => {
        if (crestSourceRef.current) crestSourceRef.current.dataset.textureStatus = "loaded";
        (crestSurface.material as THREE.Material).dispose();
        crestSurface.material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, alphaTest: 0.08, toneMapped: false });
        invalidateScene();
      });
    }
    const standPickTargets: THREE.Group[] = [];
    const standPickSurfaces: THREE.Mesh[] = [];
    const makeStand = (side: StandSide) => {
      const group = new THREE.Group();
      group.userData.standSide = side;
      standPickTargets.push(group);
      const design = getStandDesign(draft.standDesigns[side]);
      const character = getStadiumCharacter(club.id, draft.architecture, side, design.profile);
      const structure = STAND_STRUCTURES[design.profile];
      const giantEnd = design.profile === "giant-end";
      const baseRows = defaultStandRows;
      const rows = getStandRowCount(design.profile, baseRows);
      const rowRun = structure.treadDepth;
      const rowRise = structure.riserHeight;
      const curvedDeck = structure.curve > 0;
      const deckBow = (along: number, row: number) => stadiumDeckBow(design.profile, along, deckBounds, row / rows, rows * rowRun);
      const tierRun = rows * rowRun + (compactGround ? 2.5 : draft.capacity >= 30_000 ? 4.5 : 3.8);
      const tierRise = rows * rowRise + (compactGround ? 3.1 : draft.capacity <= 16_000 ? 3.8 : draft.capacity >= 30_000 ? 4.8 : 4.2);
      const roofType = draft.standRoofs?.[side] ?? draft.roof;
      const longSide = side === "north" || side === "south";
      const sign = side === "north" || side === "west" ? -1 : 1;
      const tierCount = Math.max(1, Math.min(getStandMaxTiers(draft.standDesigns[side]), tiers[side]));
      const baseSpan = longSide
        ? compactGround ? 108 : draft.capacity <= 16_000 ? 116 : draft.capacity >= 45_000 ? 140 : draft.capacity >= 30_000 ? 132 : 122
        : compactGround ? 70 : draft.capacity <= 16_000 ? 75 : draft.capacity >= 45_000 ? 88 : draft.capacity >= 30_000 ? 83 : 78;
      const span = baseSpan * structure.spanFactor;
      const halfSpan = span / 2;
      const deckBounds = getConnectedStandBounds(side, halfSpan, draft.cornerStands);
      const deckSpan = deckBounds.max - deckBounds.min;
      const deckOffset = (deckBounds.max + deckBounds.min) / 2;
      const startRadius = longSide ? 41.5 : 59.5;
      const facadeType = draft.standFacades[side];
      const glassFacade = facadeType === "Curtain glass";
      const openFacade = facadeType === "Open terrace";
      const clubPrimary = new THREE.Color(club.colors[0]);
      const clubAccent = new THREE.Color(club.colors[1]);
      // Keep club colours on the seats and small identity details. The shell,
      // roof, brick and steel retain their building material colour.
      const primaryHsl = clubPrimary.getHSL({ h: 0, s: 0, l: 0 });
      const accentHsl = clubAccent.getHSL({ h: 0, s: 0, l: 0 });
      const clubHue = primaryHsl.s > 0.24 ? primaryHsl.h : accentHsl.s > 0.24 ? accentHsl.h : (clubColorSeed % 360) / 360;
      const accentHue = accentHsl.s > 0.24 && Math.abs(accentHsl.h - clubHue) > 0.055 ? accentHsl.h : (clubHue + 0.13) % 1;
      const vividClubPrimary = new THREE.Color().setHSL(clubHue, Math.max(0.86, primaryHsl.s), THREE.MathUtils.clamp(primaryHsl.l, 0.43, 0.64));
      const vividClubAccent = new THREE.Color().setHSL(accentHue, Math.max(0.9, accentHsl.s), THREE.MathUtils.clamp(accentHsl.l, 0.49, 0.73));
      // Team colours belong on the seats, signs and small identity details.
      // The previous near-total blend dyed the concrete, roof and steel the
      // same colour as the seats, making red clubs look like a solid red toy.
      const structureBase = facadeType === "Brick & stone" ? "#986447" : facadeType === "Ribbed metal" ? "#536570" : facadeType === "Curtain glass" ? "#607a80" : openFacade ? "#858778" : "#837d70";
      const shell = material(structureBase, 0.75, facadeType === "Ribbed metal" ? 0.18 : 0.02);
      const façadeTint = structureBase;
      // An open terrace still needs a solid seating bowl below its seats. Use a
      // concrete plinth there instead of leaving the seating deck floating.
      const facadeMaterial = buildStandFacadeMaterial(openFacade ? "Exposed concrete" : facadeType, façadeTint);
      const vividStandColor = (source: THREE.Color, hueOffset = 0) => {
        const hsl = source.getHSL({ h: 0, s: 0, l: 0 });
        const hue = hsl.s > 0.24 ? hsl.h : (clubHue + hueOffset) % 1;
        // Older saved grounds used almost neutral seat colours. Give them a
        // saturated club palette that remains visible under match lighting.
        return new THREE.Color().setHSL(hue, Math.max(0.88, hsl.s), THREE.MathUtils.clamp(hsl.l, 0.55, 0.76));
      };
      const clubFacadeRib = facadeType === "Ribbed metal" ? "#829097" : "#68756f";
      const neutralConcreteRib = "#a39d8e";
      const accentFacadeBand = "#b4a375";
      const clubSeatPrimary = vividStandColor(vividClubPrimary);
      const clubSeatAccent = vividStandColor(vividClubAccent, 0.13);
      // Preserve deliberately chosen colours, while replacing older neutral
      // grey defaults with this club's colours. The helper checks legacy
      // lightness in sRGB so mid-grey saves are not mistaken for charcoal.
      const seatPalette = getStadiumSeatPalette(draft.standSeatColors[side], clubSeatPrimary);
      seatPalette[2] = seatPalette[1].clone().lerp(new THREE.Color(club.colors[1]), 0.48);
      const seatMatrices: THREE.Matrix4[] = [];
      const aisleMatrices: THREE.Matrix4[] = [];
      const seatColorIndices: number[] = [];
      const dummy = new THREE.Object3D();
      const seatYaw = side === "north" ? 0 : side === "south" ? Math.PI : side === "east" ? -Math.PI / 2 : Math.PI / 2;
      const bankHeight = Math.max(4.2, Math.hypot(rows * rowRun, rows * rowRise));
      const bankBrightness = 0.86 + THREE.MathUtils.clamp(crowdFill, 0.12, 1) * 0.14;
      const bankMaterial = showPhotographicCrowd ? new THREE.MeshStandardMaterial({
        color: new THREE.Color(bankBrightness, bankBrightness, bankBrightness),
        transparent: true,
        // Let the saved seat colour show through the crowd texture. The old
        // near-opaque overlay made every club's seats look blue-grey.
        // Photographic supporters should add life without bleaching the seat
        // colour beneath them. The old opacity made red and gold stands read
        // as the same blue-grey bank at a normal camera distance.
        // The facilities preview must show the actual selectable seat colour
        // beneath the crowd photo. The previous wash made red stands look
        // blue-grey even when the saved seat setting was correct.
        // In the designer, let the chosen seat finish stay unmistakable while
        // leaving just enough of the crowd atlas to suggest matchday life.
        opacity: mode === "facilities" ? 0.045 : 0.32,
        depthWrite: false,
        alphaTest: 0.025,
        side: THREE.DoubleSide,
        roughness: 0.96,
        metalness: 0,
        // The crowd atlas should still read as clothing and skin, but a gentle
        // home-colour tint lets the real seat sections remain visible below it.
        emissive: clubSeatPrimary.clone().multiplyScalar(0.12),
        emissiveIntensity: 0.16,
      }) : null;

      // A solid, tapered concrete substructure closes the space beneath each seating deck.
      // It follows the rake, so the stand reads as a constructed building from every orbit angle.
      for (let tier = 0; tier < tierCount && !curvedDeck; tier += 1) {
        const underDeck = new THREE.Shape();
        underDeck.moveTo(0, 0.45);
        underDeck.lineTo(0, 1.38);
        for (let row = 0; row < rows; row += 1) {
          const radial = row * rowRun;
          const y = 1.5 + tier * tierRise + row * rowRise;
          underDeck.lineTo(radial + rowRun * 0.72, y + 0.05);
          underDeck.lineTo(radial + rowRun, y + rowRise + 0.06);
        }
        underDeck.lineTo(rows * rowRun, 0.45);
        underDeck.closePath();
        const mass = new THREE.Mesh(new THREE.ExtrudeGeometry(underDeck, { depth: Math.max(1, deckSpan - 0.3), bevelEnabled: false }), facadeMaterial);
        if (longSide) {
          mass.rotation.y = sign < 0 ? Math.PI / 2 : -Math.PI / 2;
          mass.position.set(deckOffset + (sign < 0 ? -1 : 1) * (deckSpan - 0.3) / 2, 0, sign * (startRadius + tier * tierRun));
        } else {
          mass.scale.x = sign;
          mass.position.set(sign * (startRadius + tier * tierRun), 0, deckOffset - (deckSpan - 0.3) / 2);
        }
        mass.castShadow = true;
        mass.receiveShadow = true;
        group.add(mass);
      }
      for (let tier = 0; tier < tierCount; tier += 1) {
        if (curvedDeck) {
          const deck = new THREE.Mesh(createCurvedStadiumDeck({ profile: design.profile, side, bounds: deckBounds,
            radius: startRadius + tier * tierRun, baseY: 1.5 + tier * tierRise, rows, run: rowRun, rise: rowRise }),
            new THREE.MeshStandardMaterial({ color: structureBase, roughness: .86, side: THREE.DoubleSide }));
          deck.castShadow = true;
          deck.receiveShadow = true;
          group.add(deck);
        }
        if (tier > 0) {
          const lowerDeckTop = 1.5 + (tier - 1) * tierRise + (rows - 1) * rowRise + 0.42;
          const upperDeckBottom = 1.5 + tier * tierRise;
          const supportHeight = Math.max(0.8, upperDeckBottom - lowerDeckTop);
          const supportRadius = startRadius + tier * tierRun - 1.9;
          addBox(longSide ? deckSpan : 3.8, supportHeight, longSide ? 3.8 : deckSpan, longSide ? deckOffset : sign * supportRadius, lowerDeckTop + supportHeight / 2, longSide ? sign * supportRadius : deckOffset, shell, group, 0.64);
        }
        for (let row = 0; row < rows; row += 1) {
          const radial = startRadius + tier * tierRun + row * rowRun;
          const y = 1.5 + tier * tierRise + row * rowRise;
          const centerRadial = radial + rowRun * 0.5;
          if (curvedDeck) {
            // The continuous deck mesh carries the curved treads and risers.
          } else if (longSide) {
            addBox(deckSpan, 0.42, rowRun, deckOffset, y, sign * centerRadial, row % 2 ? terrace : shell, group);
            addBox(deckSpan, 0.2, 0.16, deckOffset, y - 0.31, sign * (radial + rowRun - 0.08), "#d2d1c3", group, 0.55);
            if (design.profile === "standing" || draft.standDesigns[side] === "continental-wall") addBox(deckSpan - 1, 0.16, 0.16, deckOffset, y + 0.9, sign * (radial + rowRun - 0.12), "#d8b761", group, 0.38);
          } else {
            addBox(rowRun, 0.42, deckSpan, sign * centerRadial, y, deckOffset, row % 2 ? terrace : shell, group);
            addBox(0.16, 0.2, deckSpan, sign * (radial + rowRun - 0.08), y - 0.31, deckOffset, "#d2d1c3", group, 0.55);
            if (design.profile === "standing" || draft.standDesigns[side] === "continental-wall") addBox(0.16, 0.16, deckSpan - 1, sign * (radial + rowRun - 0.12), y + 0.9, deckOffset, "#d8b761", group, 0.38);
          }
          // Stair flights replace the two missing seat columns in each block.
          // Instance the treads to keep the draw-call count low.
          if (draft.seats) {
            const columns = Math.floor(span / 0.94);
            for (let column = 22; column < columns; column += 24) {
              const along = -((columns - 1) * 0.94) / 2 + (column + .5) * .94;
              if (along < deckBounds.min + 1 || along > deckBounds.max - 1) continue;
              for (let step = 0; step < 2; step++) {
                const r = radial + (step + .5) * rowRun / 2 + deckBow(along, row + (step + .5) / 2);
                dummy.position.set(longSide ? along : sign * r, y + .23 + step * rowRise / 2, longSide ? sign * r : along);
                dummy.rotation.set(0, 0, 0);
                dummy.scale.set(longSide ? 1.72 : rowRun / 2, .16, longSide ? rowRun / 2 : 1.72);
                dummy.updateMatrix();
                aisleMatrices.push(dummy.matrix.clone());
              }
            }
          }
          // Keep the club's coloured seat model beneath the transparent crowd
          // atlas at every attendance level. Empty gaps still reveal the
          // actual stand colour on matchday instead of a grey backing.
          if (draft.seats) {
            const seatSpacing = 0.94;
            const columns = Math.floor(span / seatSpacing);
            for (let column = 0; column < columns; column += 1) {
              const sectionPosition = column % 24;
              if (sectionPosition === 22 || sectionPosition === 23) continue;
              const along = -((columns - 1) * seatSpacing) / 2 + column * seatSpacing;
              // Leave the corner sector to its own curved rows. The two
              // separate seat grids used to occupy the same edge columns.
              if (along < deckBounds.min + 0.45 || along > deckBounds.max - 0.45) continue;
              const seatRadial = radial + 0.46 + deckBow(along, row + .46 / rowRun);
              dummy.position.set(longSide ? along : sign * seatRadial, y + 0.18, longSide ? sign * seatRadial : along);
              const seatTangent = stadiumDeckTangent(design.profile, along, deckBounds, (row + .46 / rowRun) / rows, rows * rowRun);
              dummy.rotation.set(0, seatYaw + (side === "south" || side === "west" ? -seatTangent : seatTangent), 0);
              // Keep individual seats legible from the aerial designer view.
              // Slightly fuller chairs and club-colour emissive below prevent
              // the seating from blending into grey concrete at laptop scale.
              dummy.scale.set(1, 1.06, 1);
              dummy.updateMatrix();
              seatMatrices.push(dummy.matrix.clone());
              // Keep the selected finish dominant across a stand. Use only
              // occasional lighter blocks as a seating pattern, so a red
              // stand still reads as red from the normal stadium camera.
              seatColorIndices.push(stadiumSeatAccent(character, column, row, tier) ? 2 : 1);
            }
          } else {
            for (const aisle of [-0.4, 0, 0.4]) {
              const aisleRadial = radial + 0.48;
              const aisleAlong = aisle * halfSpan;
              if (longSide) {
                addBox(0.19, 1.35, 0.13, aisleAlong, y + 0.68, sign * aisleRadial, "#d9b45f", group, 0.35);
                addBox(0.95, 0.12, 0.1, aisleAlong, y + 1.3, sign * aisleRadial, "#d9b45f", group, 0.35);
              } else {
                addBox(0.13, 1.35, 0.19, sign * aisleRadial, y + 0.68, aisleAlong, "#d9b45f", group, 0.35);
                addBox(0.1, 0.12, 0.95, sign * aisleRadial, y + 1.3, aisleAlong, "#d9b45f", group, 0.35);
              }
            }
          }
        }
        if (tier < tierCount - 1) {
          const concourseRadius = startRadius + tier * tierRun + rows * rowRun + 1.9;
          const concourseY = 1.7 + tier * tierRise + rows * rowRise + 1.9;
          const concourseColor = "#a99b7d";
          const concourseFloor = addBox(longSide ? deckSpan : 4.4, 0.55, longSide ? 4.4 : deckSpan, longSide ? deckOffset : sign * concourseRadius, concourseY, longSide ? sign * concourseRadius : deckOffset, concourseColor, group, 0.54);
          concourseFloor.receiveShadow = true;
          const outerConcourseEdge = concourseRadius + 1.94;
          const glassWall = new THREE.Mesh(new THREE.BoxGeometry(longSide ? deckSpan : 0.35, 3.15, longSide ? 0.35 : deckSpan), glass);
          glassWall.position.set(longSide ? deckOffset : sign * outerConcourseEdge, concourseY + 1.8, longSide ? sign * outerConcourseEdge : deckOffset);
          glassWall.castShadow = true;
          group.add(glassWall);
          for (let mullion = -5; mullion <= 5; mullion += 1) {
            const along = deckOffset + mullion * (deckSpan / 11);
            if (longSide) addBox(0.22, 3.35, 0.26, along, concourseY + 1.8, sign * outerConcourseEdge, "#d3ddd2", group, 0.3);
            else addBox(0.26, 3.35, 0.22, sign * outerConcourseEdge, concourseY + 1.8, along, "#d3ddd2", group, 0.3);
          }
        }
      }
      if (aisleMatrices.length) {
        const stairs = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material("#a49e8b", .9), aisleMatrices.length);
        aisleMatrices.forEach((matrix, index) => stairs.setMatrixAt(index, matrix));
        stairs.instanceMatrix.needsUpdate = true;
        stairs.receiveShadow = true;
        group.add(stairs);
      }
      if (seatMatrices.length) {
        const standSeatMaterial = seatMaterial.clone();
        standSeatMaterial.emissive.copy(seatPalette[1]);
        // Seat colour must survive roof shade, distance and mobile rendering.
        standSeatMaterial.emissiveIntensity = 0.16;
        const seats = new THREE.InstancedMesh(seatGeometry, standSeatMaterial, seatMatrices.length);
        seatMatrices.forEach((matrix, index) => { seats.setMatrixAt(index, matrix); seats.setColorAt(index, seatPalette[seatColorIndices[index]]); });
        seats.instanceMatrix.needsUpdate = true;
        if (seats.instanceColor) seats.instanceColor.needsUpdate = true;
        seats.castShadow = true;
        seats.receiveShadow = true;
        group.add(seats);
      }
      // Photographic crowd banks give the live camera human-scale faces and
      // clothing, while the club's own editable 3D bowl, tiers and roof remain
      // the same saved design shown in Club Facilities.
      if (showPhotographicCrowd && bankMaterial) {
        for (let tier = 0; tier < tierCount; tier += 1) {
          const panelWidth = Math.max(1, deckSpan - 0.9);
          const alongOffset = deckOffset;
          const bankGeometry = new THREE.PlaneGeometry(panelWidth, bankHeight, curvedDeck ? 24 : 1, curvedDeck ? 8 : 1);
          const crowdBank = new THREE.Mesh(bankGeometry, bankMaterial.clone());
          // Match the rake of the saved seating deck. The old vertical strip
          // sat on the front lip of each stand, making the crowd look like a
          // narrow sticker instead of a full bank of spectators.
          const bankRadial = startRadius + tier * tierRun + rows * rowRun * 0.5 + 0.26;
          const bankY = 1.5 + tier * tierRise + rows * rowRise * 0.5;
          crowdBank.position.set(
            longSide ? alongOffset : sign * bankRadial,
            bankY,
            longSide ? sign * bankRadial : alongOffset,
          );
          const along = side === "north" ? new THREE.Vector3(1, 0, 0)
            : side === "south" ? new THREE.Vector3(-1, 0, 0)
              : side === "east" ? new THREE.Vector3(0, 0, 1)
                : new THREE.Vector3(0, 0, -1);
          const outward = side === "north" ? new THREE.Vector3(0, 0, -1)
            : side === "south" ? new THREE.Vector3(0, 0, 1)
              : side === "east" ? new THREE.Vector3(1, 0, 0)
                : new THREE.Vector3(-1, 0, 0);
          const slope = outward.multiplyScalar(rowRun).add(new THREE.Vector3(0, rowRise, 0)).normalize();
          const normal = along.clone().cross(slope).normalize();
          const up = normal.clone().cross(along).normalize();
          crowdBank.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(along, up, normal));
          if (curvedDeck) {
            // Bend the crowd surface with the seating rows in the bank's local
            // coordinates. A flat atlas otherwise cuts through the curved deck.
            const inverse = crowdBank.quaternion.clone().invert();
            const outwardLocal = new THREE.Vector3(longSide ? 0 : sign, 0, longSide ? sign : 0).applyQuaternion(inverse);
            const vertices = bankGeometry.getAttribute("position");
            for (let i = 0; i < vertices.count; i++) {
              const worldAlong = alongOffset + vertices.getX(i) * (side === "south" || side === "west" ? -1 : 1);
              const fraction = vertices.getY(i) / bankHeight + .5;
              const bow = deckBow(worldAlong, fraction * rows);
              vertices.setXYZ(i, vertices.getX(i) + outwardLocal.x * bow, vertices.getY(i) + outwardLocal.y * bow,
                vertices.getZ(i) + outwardLocal.z * bow);
            }
            vertices.needsUpdate = true;
            bankGeometry.computeVertexNormals();
          }
          crowdBank.renderOrder = 2;
          crowdBank.frustumCulled = false;
          crowdBankTargets.push({ mesh: crowdBank, side, tier, span: panelWidth, bankHeight });
          group.add(crowdBank);
        }
        bankMaterial.dispose();
      }

      const topY = 1.7 + (tierCount - 1) * tierRise + rows * rowRise;
      const outerRadius = startRadius + (tierCount - 1) * tierRun + rows * rowRun;
      const outerFacadeY = Math.max(3, topY * 0.42);
      const facadeRadius = outerRadius + 1.8;
      const facadeHeight = Math.max(7, topY * 0.42);
      const addMasonryArches = () => {
        if (facadeType !== "Brick & stone") return;
        const bayCount = Math.max(4, Math.floor(deckSpan / 9));
        const stone = material("#c29a72", 0.78, 0.02);
        for (let bay = 0; bay < bayCount; bay += 1) {
          const along = deckBounds.min + (bay + 0.5) * deckSpan / bayCount;
          const arch = new THREE.Mesh(new THREE.TorusGeometry(1.28, 0.15, 7, 20, Math.PI), stone);
          arch.position.set(longSide ? along : sign * (facadeRadius + 2.42), 3.55, longSide ? sign * (facadeRadius + 2.42) : along);
          if (!longSide) arch.rotation.y = Math.PI / 2;
          arch.castShadow = true;
          group.add(arch);
          addBox(longSide ? 0.26 : 0.18, 1.25, longSide ? 0.18 : 0.26, longSide ? along - 1.28 : sign * (facadeRadius + 2.42), 2.95, longSide ? sign * (facadeRadius + 2.42) : along - 1.28, stone, group, 0.2);
          addBox(longSide ? 0.26 : 0.18, 1.25, longSide ? 0.18 : 0.26, longSide ? along + 1.28 : sign * (facadeRadius + 2.42), 2.95, longSide ? sign * (facadeRadius + 2.42) : along + 1.28, stone, group, 0.2);
        }
      };
      addMasonryArches();
      if (longSide) {
        addBox(deckSpan, openFacade ? 1.1 : 2.5, 4, deckOffset, openFacade ? 0.55 : 1.25, sign * facadeRadius, façadeTint, group, 0.58);
        addBox(deckSpan, 0.52, 4.4, deckOffset, 2.7, sign * facadeRadius, accentFacadeBand, group, 0.6);
        const windowBandHeight = Math.max(2.2, facadeHeight - 4.2);
        if (glassFacade) {
          const glazedBand = new THREE.Mesh(new THREE.BoxGeometry(deckSpan - 1.5, windowBandHeight, 0.22), glass);
          glazedBand.position.set(deckOffset, 2.8 + windowBandHeight / 2, sign * (facadeRadius + 2.06));
          group.add(glazedBand);
          for (let mullion = -8; mullion <= 8; mullion += 1) addBox(0.32, windowBandHeight + 0.2, 0.34, deckOffset + mullion * (deckSpan / 17), 2.8 + windowBandHeight / 2, sign * (facadeRadius + 2.13), clubFacadeRib, group, 0.42);
        } else if (openFacade) {
          const posts = Math.max(8, Math.floor(deckSpan / 5));
          for (let post = 0; post <= posts; post += 1) {
            const x = deckBounds.min + post * deckSpan / posts;
            addBox(0.48, windowBandHeight + 0.4, 0.55, x, 2.8 + windowBandHeight / 2, sign * (facadeRadius + 2.2), "#d5d0bc", group, 0.62);
          }
          addBox(deckSpan, 0.28, 0.42, deckOffset, 2.95, sign * (facadeRadius + 2.32), club.colors[0], group, 0.52);
        } else {
          addBox(deckSpan - 1.5, windowBandHeight, 0.28, deckOffset, 2.8 + windowBandHeight / 2, sign * (facadeRadius + 2.06), facadeMaterial!, group, facadeType === "Brick & stone" ? 0.93 : 0.68);
          const ribs = facadeType === "Ribbed metal" ? 20 : facadeType === "Exposed concrete" ? 8 : 12;
          for (let rib = 0; rib <= ribs; rib += 1) {
            const x = deckBounds.min + rib * (deckSpan / ribs);
            addBox(facadeType === "Ribbed metal" ? 0.27 : 0.46, windowBandHeight + 0.18, 0.42, x, 2.8 + windowBandHeight / 2, sign * (facadeRadius + 2.19), facadeType === "Brick & stone" ? "#98765d" : facadeType === "Ribbed metal" ? clubFacadeRib : neutralConcreteRib, group, 0.75);
          }
          for (let window = -3; window <= 3; window += 1) addBox(3.4, 1.15, 0.12, deckOffset + window * (deckSpan / 8), 4.4, sign * (facadeRadius + 2.34), "#b8c4ad", group, 0.42);
        }
        const pierCount = compactGround ? 5 : 8;
        for (let pier = 0; pier <= pierCount; pier += 1) {
          const x = deckBounds.min + pier * deckSpan / pierCount;
          addBox(0.78, windowBandHeight + 0.55, 0.62, x, 2.8 + windowBandHeight / 2, sign * (facadeRadius + 2.32), facadeType === "Brick & stone" ? "#b38a67" : clubFacadeRib, group, 0.56);
          addBox(1.5, 0.4, 1.25, x, 2.97 + windowBandHeight, sign * (facadeRadius + 2.34), club.colors[1], group, 0.42);
        }
        addBox(deckSpan, 0.7, 4.2, deckOffset, facadeHeight + 0.35, sign * facadeRadius, façadeTint, group, 0.58);
        const selectionStripe = addBox(deckSpan, 0.42, 0.5, deckOffset, 3.24, sign * (facadeRadius + 2.22), club.colors[1], group, 0.34);
        selectionStripe.visible = selectedStandRef.current === side;
        selectionIndicatorsRef.current[side] = selectionStripe;
        const entrances = compactGround ? [-0.31, 0, 0.31] : [-0.36, -0.12, 0.12, 0.36];
        for (const fraction of entrances) {
          const entranceX = deckOffset + deckSpan * fraction;
          addBox(3.4, 3.1, 0.42, entranceX, 1.82, sign * (facadeRadius + 2.3), "#253a32", group, 0.35);
          addBox(4.3, 0.46, 2.15, entranceX, 3.64, sign * (facadeRadius + 2.75), club.colors[0], group, 0.48);
          addBox(0.24, 2.75, 0.5, entranceX - 1.7, 1.82, sign * (facadeRadius + 2.52), "#d0c49b", group, 0.55);
          addBox(0.24, 2.75, 0.5, entranceX + 1.7, 1.82, sign * (facadeRadius + 2.52), "#d0c49b", group, 0.55);
        }
      } else {
        addBox(4, openFacade ? 1.1 : 2.5, deckSpan, sign * facadeRadius, openFacade ? 0.55 : 1.25, deckOffset, façadeTint, group, 0.58);
        addBox(4.4, 0.52, deckSpan, sign * facadeRadius, 2.7, deckOffset, accentFacadeBand, group, 0.6);
        const windowBandHeight = Math.max(2.2, facadeHeight - 4.2);
        if (glassFacade) {
          const glazedBand = new THREE.Mesh(new THREE.BoxGeometry(0.22, windowBandHeight, deckSpan - 1.5), glass);
          glazedBand.position.set(sign * (facadeRadius + 2.06), 2.8 + windowBandHeight / 2, deckOffset);
          group.add(glazedBand);
          for (let mullion = -5; mullion <= 5; mullion += 1) addBox(0.34, windowBandHeight + 0.2, 0.32, sign * (facadeRadius + 2.13), 2.8 + windowBandHeight / 2, deckOffset + mullion * (deckSpan / 11), clubFacadeRib, group, 0.42);
        } else if (openFacade) {
          const posts = Math.max(6, Math.floor(deckSpan / 5));
          for (let post = 0; post <= posts; post += 1) {
            const z = deckBounds.min + post * deckSpan / posts;
            addBox(0.55, windowBandHeight + 0.4, 0.48, sign * (facadeRadius + 2.2), 2.8 + windowBandHeight / 2, z, "#d5d0bc", group, 0.62);
          }
          addBox(0.42, 0.28, deckSpan, sign * (facadeRadius + 2.32), 2.95, deckOffset, club.colors[0], group, 0.52);
        } else {
          addBox(0.28, windowBandHeight, deckSpan - 1.5, sign * (facadeRadius + 2.06), 2.8 + windowBandHeight / 2, deckOffset, facadeMaterial!, group, facadeType === "Brick & stone" ? 0.93 : 0.68);
          const ribs = facadeType === "Ribbed metal" ? 13 : facadeType === "Exposed concrete" ? 6 : 8;
          for (let rib = 0; rib <= ribs; rib += 1) {
            const z = deckBounds.min + rib * (deckSpan / ribs);
            addBox(0.42, windowBandHeight + 0.18, facadeType === "Ribbed metal" ? 0.27 : 0.46, sign * (facadeRadius + 2.19), 2.8 + windowBandHeight / 2, z, facadeType === "Brick & stone" ? new THREE.Color("#b38a67").lerp(vividClubPrimary, 0.3).getStyle() : facadeType === "Ribbed metal" ? clubFacadeRib : neutralConcreteRib, group, 0.75);
          }
          for (let window = -2; window <= 2; window += 1) addBox(0.12, 1.15, 3.4, sign * (facadeRadius + 2.34), 4.4, deckOffset + window * (deckSpan / 6), "#b8c4ad", group, 0.42);
        }
        const pierCount = compactGround ? 4 : 5;
        for (let pier = 0; pier <= pierCount; pier += 1) {
          const z = deckBounds.min + pier * deckSpan / pierCount;
          addBox(0.62, windowBandHeight + 0.55, 0.78, sign * (facadeRadius + 2.32), 2.8 + windowBandHeight / 2, z, facadeType === "Brick & stone" ? "#b38a67" : clubFacadeRib, group, 0.56);
          addBox(1.25, 0.4, 1.5, sign * (facadeRadius + 2.34), 2.97 + windowBandHeight, z, club.colors[1], group, 0.42);
        }
        addBox(4.2, 0.7, deckSpan, sign * facadeRadius, facadeHeight + 0.35, deckOffset, façadeTint, group, 0.58);
        const selectionStripe = addBox(0.5, 0.42, deckSpan, sign * (facadeRadius + 2.22), 3.24, deckOffset, club.colors[1], group, 0.34);
        selectionStripe.visible = selectedStandRef.current === side;
        selectionIndicatorsRef.current[side] = selectionStripe;
        const entrances = compactGround ? [-0.28, 0, 0.28] : [-0.34, 0, 0.34];
        for (const fraction of entrances) {
          const entranceZ = deckOffset + deckSpan * fraction;
          addBox(0.42, 3.1, 3.4, sign * (facadeRadius + 2.3), 1.82, entranceZ, "#253a32", group, 0.35);
          addBox(2.15, 0.46, 4.3, sign * (facadeRadius + 2.75), 3.64, entranceZ, club.colors[0], group, 0.48);
          addBox(0.5, 2.75, 0.24, sign * (facadeRadius + 2.52), 1.82, entranceZ - 1.7, "#d0c49b", group, 0.55);
          addBox(0.5, 2.75, 0.24, sign * (facadeRadius + 2.52), 1.82, entranceZ + 1.7, "#d0c49b", group, 0.55);
        }
      }
      // Architectural details follow the selected stand, independently of the
      // ground's architectural family. Keep all members on the solid frontage.
      if (design.profile === "metal-shroud" || design.profile === "urban-grandstand" || design.profile === "sweeping-canopy") {
        const point = (along: number, radius: number, y: number) => new THREE.Vector3(
          longSide ? along : sign * radius, y, longSide ? sign * radius : along,
        );
        const members: StructuralBeam[] = [];
        const radius = facadeRadius + 2.38;
        const count = Math.max(5, Math.round(deckSpan / (design.profile === "metal-shroud" ? 2.6 : 8)));
        const height = Math.max(2.2, facadeHeight - 4.2);
        for (let index = 0; index <= count; index += 1) {
          const along = deckBounds.min + deckSpan * index / count;
          if (design.profile === "metal-shroud") {
            // Shallow angled fins catch light on the metal skin.
            members.push({ from: point(along, radius + .05, 2.9),
              to: point(Math.min(deckBounds.max, along + .65), radius + .34, 2.8 + height),
              thickness: .14, color: index % 4 ? "#aab3b3" : "#718084" });
          } else if (design.profile === "urban-grandstand") {
            members.push({ from: point(along, radius, facadeHeight + .5),
              to: point(along, outerRadius + 1.8, topY + 2.3), thickness: .32, color: "#707d79" });
          } else {
            members.push({ from: point(along, radius, 3), to: point(along, radius + .32, facadeHeight + .2),
              thickness: .2, color: "#afc2bf" });
          }
        }
        if (design.profile === "metal-shroud") {
          for (const fraction of [.28, .57, .86]) {
            const y = 2.8 + height * fraction;
            if (longSide) addBox(deckSpan, .24, .38, deckOffset, y, sign * (radius + .12), "#b8bdbc", group, .34);
            else addBox(.38, .24, deckSpan, sign * (radius + .12), y, deckOffset, "#b8bdbc", group, .34);
          }
        }
        const detailBatch = createStructuralBeamBatch(members);
        if (detailBatch) group.add(detailBatch);
      }
      // Grounded entrance bollards mark the public access points on each stand.
      for (const entrance of [-0.32, 0.32]) {
        for (const offset of [-2.1, 2.1]) {
          const along = deckOffset + deckSpan * entrance + offset;
          addBox(longSide ? 0.32 : 0.32, 1.15, 0.32, longSide ? along : sign * (facadeRadius + 4.1), 0.575, longSide ? sign * (facadeRadius + 4.1) : along, "#465654", group, 0.5);
          addBox(0.36, 0.18, 0.36, longSide ? along : sign * (facadeRadius + 4.1), 0.95, longSide ? sign * (facadeRadius + 4.1) : along, club.colors[1], group, 0.4);
        }
      }
      const faceRotation = longSide ? side === "north" ? Math.PI : 0 : side === "west" ? -Math.PI / 2 : Math.PI / 2;
      const standName = getStadiumStandTitle(club, draft, side);
      const plaqueNote = side === "north" ? "Official stadium partner"
        : side === "east" ? "Honouring the club's greats"
          : side === "south" ? `Established ${club.foundedYear ?? "by the community"}`
            : "The home end";
      const exteriorSignWidth = Math.min(deckSpan * 0.48, 38);
      const signOffset = deckOffset;
      const exteriorSignHeight = 2.5;
      const exteriorSignY = Math.max(2.1, Math.min(facadeHeight - 1.7, facadeHeight * 0.62));
      // Mount one compact stand plaque directly onto the outer facade in every
      // facilities view. Keep it within the wall height so it cannot appear to
      // float above the roofline.
      const showExteriorStandName = mode === "facilities";
      const showPitchStandName = mode === "facilities" && preset === "Pitch";
      if (showExteriorStandName && side !== mainStand && longSide) {
        addBox(exteriorSignWidth + 1.4, exteriorSignHeight + 0.48, 0.54, signOffset, exteriorSignY, sign * (facadeRadius + 2.52), "#0b1820", group, 0.34);
        addBox(exteriorSignWidth + 0.8, 0.14, 0.59, signOffset, exteriorSignY + exteriorSignHeight / 2, sign * (facadeRadius + 2.55), club.colors[1], group, 0.34);
        const exteriorPlaque = new THREE.Mesh(new THREE.PlaneGeometry(exteriorSignWidth, exteriorSignHeight), new THREE.MeshBasicMaterial({ map: standPlaqueTexture(standName, plaqueNote, club.colors[0], club.colors[1], exteriorSignWidth / exteriorSignHeight), side: THREE.DoubleSide, toneMapped: false }));
        exteriorPlaque.position.set(signOffset, exteriorSignY, sign * (facadeRadius + 2.82));
        exteriorPlaque.rotation.y = faceRotation;
        group.add(exteriorPlaque);
      } else if (showExteriorStandName && side !== mainStand) {
        addBox(0.54, exteriorSignHeight + 0.48, exteriorSignWidth + 1.4, sign * (facadeRadius + 2.52), exteriorSignY, signOffset, "#0b1820", group, 0.34);
        addBox(0.59, 0.14, exteriorSignWidth + 0.8, sign * (facadeRadius + 2.55), exteriorSignY + exteriorSignHeight / 2, signOffset, club.colors[1], group, 0.34);
        const exteriorPlaque = new THREE.Mesh(new THREE.PlaneGeometry(exteriorSignWidth, exteriorSignHeight), new THREE.MeshBasicMaterial({ map: standPlaqueTexture(standName, plaqueNote, club.colors[0], club.colors[1], exteriorSignWidth / exteriorSignHeight), side: THREE.DoubleSide, toneMapped: false }));
        exteriorPlaque.position.set(sign * (facadeRadius + 2.82), exteriorSignY, signOffset);
        exteriorPlaque.rotation.y = faceRotation;
        group.add(exteriorPlaque);
      }
      if (mode === "facilities" && side === mainStand) {
        // Separate the mounted crest from the lettering so its proportions stay intact.
        const { crest, crestCenter, nameCenter, nameWidth } = getStadiumSignLayout(side, deckBounds, facadeHeight, true);
        const signWidth = nameWidth;
        const signHeight = Math.min(1.85, facadeHeight * 0.23);
        const { height: crestHeight, width: crestWidth } = crest;
        const signY = Math.min(facadeHeight - crestHeight / 2 - 0.35, Math.max(3.5, facadeHeight * 0.64));
        const crestAlong = crestCenter;
        const signRadial = sign * (facadeRadius + 2.82);
        if (longSide) {
          addBox(signWidth + 0.5, signHeight + 0.35, 0.42, nameCenter, signY, sign * (facadeRadius + 2.54), "#172722", group, 0.4);

        } else {
          addBox(0.42, signHeight + 0.35, signWidth + 0.5, sign * (facadeRadius + 2.54), signY, nameCenter, "#172722", group, 0.4);

        }
        const namePlate = new THREE.Mesh(new THREE.PlaneGeometry(signWidth, signHeight), new THREE.MeshBasicMaterial({ map: standPlaqueTexture(standName, plaqueNote, club.colors[0], club.colors[1], signWidth / signHeight), side: THREE.DoubleSide, toneMapped: false }));
        namePlate.position.set(longSide ? nameCenter : signRadial, signY, longSide ? signRadial : nameCenter);
        namePlate.rotation.y = faceRotation;
        group.add(namePlate);
        // Mount the transparent enamel artwork flush with the facade signage.
        crestSurface.material.depthWrite = false;
        crestSurface.geometry.dispose();
        crestSurface.geometry = new THREE.PlaneGeometry(crestWidth, crestHeight);
        const crestRadial = sign * (facadeRadius + 2.78);
        crestSurface.position.set(longSide ? crestAlong : crestRadial, signY, longSide ? crestRadial : crestAlong);
        crestSurface.rotation.y = faceRotation;
        group.add(crestSurface);
        // Follow the actual badge silhouette for a shallow cast-metal backing.
        // A rectangular mount makes the crest look like a sticker on the wall.
        const outline = crestSvg?.querySelector<SVGPathElement>(":scope > path");
        if (outline && crestWidth > 0 && crestHeight > 0) {
          const length = outline.getTotalLength();
          const points = Array.from({ length: 128 }, (_, index) => {
            const point = outline.getPointAtLength(length * index / 128);
            return new THREE.Vector2((point.x - 64) / 128 * crestWidth * 1.035, (68 - point.y) / 136 * crestHeight * 1.035);
          });
          const backing = new THREE.Mesh(
            new THREE.ExtrudeGeometry(new THREE.Shape(points), { depth: .12, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: .025, bevelThickness: .025 }),
            new THREE.MeshStandardMaterial({ color: "#746447", metalness: .65, roughness: .38 }),
          );
          backing.rotation.y = faceRotation;
          backing.position.copy(crestSurface.position).add(new THREE.Vector3(0, 0, -.16).applyAxisAngle(new THREE.Vector3(0, 1, 0), faceRotation));
          group.add(backing);
        }
      }
      const fasciaNameWidth = Math.min(deckSpan * 0.67, 74);
      const fasciaNameY = Math.max(2.4, topY - 1.25);
      const fasciaNameRadial = startRadius + (tierCount - 1) * tierRun + rows * rowRun - 0.5;
      const fasciaNameX = longSide ? deckOffset : sign * fasciaNameRadial;
      const fasciaNameZ = longSide ? sign * fasciaNameRadial : deckOffset;
      if (showPitchStandName) {
        if (longSide) addBox(fasciaNameWidth + 2, 4.9, 0.92, fasciaNameX, fasciaNameY, fasciaNameZ, "#0b1820", group, 0.36);
        else addBox(0.92, 4.9, fasciaNameWidth + 2, fasciaNameX, fasciaNameY, fasciaNameZ, "#0b1820", group, 0.36);
        const fasciaName = new THREE.Mesh(
          new THREE.PlaneGeometry(fasciaNameWidth, 4.4),
          new THREE.MeshBasicMaterial({ map: standFasciaTexture(standName, plaqueNote, club.colors[0], club.colors[1]), side: THREE.DoubleSide, toneMapped: false }),
        );
        fasciaName.position.set(
          longSide ? 0 : fasciaNameX - sign * 0.4,
          fasciaNameY,
          longSide ? fasciaNameZ - sign * 0.46 : deckOffset,
        );
        fasciaName.rotation.y = longSide ? (side === "north" ? 0 : Math.PI) : (side === "east" ? -Math.PI / 2 : Math.PI / 2);
        group.add(fasciaName);
      }
      const frontage = draft.standFrontages[side];
      if (frontage !== "None") {
        if (longSide) {
          const panelWidth = Math.min(deckSpan * 0.44, 30);
          addBox(panelWidth, 4.3, 0.5, deckOffset, 4.5, sign * (facadeRadius + 2.38), frontage === "Club superstore" ? "#c6a35c" : frontage === "Restaurant" ? "#8b5b43" : "#637d69", group, 0.4);
          addBox(panelWidth + 1.4, 0.46, 0.9, deckOffset, 6.9, sign * (facadeRadius + 2.48), club.colors[0], group, 0.38);
          addLabel(frontage.toUpperCase(), deckOffset, 7.02, sign * (facadeRadius + 2.98), panelWidth * 0.84, 1.05, "#183027", side === "north" ? Math.PI : 0);
        } else {
          const panelWidth = Math.min(deckSpan * 0.44, 26);
          addBox(0.5, 4.3, panelWidth, sign * (facadeRadius + 2.38), 4.5, deckOffset, frontage === "Club superstore" ? "#c6a35c" : frontage === "Restaurant" ? "#8b5b43" : "#637d69", group, 0.4);
          addBox(0.9, 0.46, panelWidth + 1.4, sign * (facadeRadius + 2.48), 6.9, deckOffset, club.colors[0], group, 0.38);
          addLabel(frontage.toUpperCase(), sign * (facadeRadius + 2.98), 7.02, deckOffset, panelWidth * 0.84, 1.05, "#183027", side === "west" ? -Math.PI / 2 : Math.PI / 2);
        }
      }
      if (giantEnd || design.profile === "modular" || design.profile === "truss" || design.profile === "ribbon") {
        const trussColor = giantEnd ? "#7b8d86" : design.profile === "modular" ? "#adb7a9" : "#8a9692";
        for (const edge of [-1, 1]) {
          const base = new THREE.Vector3(longSide ? edge * halfSpan : sign * (startRadius + rows * rowRun), 3, longSide ? sign * (startRadius + rows * rowRun) : edge * halfSpan);
          const top = new THREE.Vector3(longSide ? edge * halfSpan : sign * (outerRadius + 4), topY + 4, longSide ? sign * (outerRadius + 4) : edge * halfSpan);
          beam(base, top, giantEnd ? 0.85 : 0.45, trussColor, group);
          beam(new THREE.Vector3(base.x, top.y, base.z), new THREE.Vector3(top.x, base.y, top.z), giantEnd ? 0.45 : 0.28, trussColor, group);
        }
      }
      if (design.profile === "modular") {
        const moduleCount = Math.max(4, Math.floor(span / 18));
        for (let module = 0; module <= moduleCount; module += 1) {
          const along = -halfSpan + module * span / moduleCount;
          if (longSide) {
            beam(new THREE.Vector3(along, 1.2, sign * (outerRadius + 1.8)), new THREE.Vector3(along, topY + 2, sign * (outerRadius + 1.8)), 0.35, "#bec8b8", group);
            addBox(0.9, 0.45, 0.6, along, 1.15, sign * (outerRadius + 1.8), "#d4bd77", group, 0.3);
          } else {
            beam(new THREE.Vector3(sign * (outerRadius + 1.8), 1.2, along), new THREE.Vector3(sign * (outerRadius + 1.8), topY + 2, along), 0.35, "#bec8b8", group);
            addBox(0.6, 0.45, 0.9, sign * (outerRadius + 1.8), 1.15, along, "#d4bd77", group, 0.3);
          }
        }
      }
      for (let tier = 0; tier < tierCount; tier += 1) {
        const ribbonRadius = startRadius + tier * tierRun - 0.5;
        const ribbonY = 1.7 + tier * tierRise + 0.95;
        if (longSide) addBox(span, 0.48, 0.52, 0, ribbonY, sign * ribbonRadius, club.colors[0], group, 0.35);
        else addBox(0.52, 0.48, span, sign * ribbonRadius, ribbonY, 0, club.colors[0], group, 0.35);
      }
      const boxCount = Math.min(20, draft.executiveBoxesBySide?.[side] ?? 0);
      if (boxCount > 0) {
        const boxTier = tierCount > 1 ? Math.floor(tierCount / 2) : 0;
        const boxY = tierCount > 1 ? 1.7 + Math.max(0, boxTier - 1) * tierRise + rows * rowRise + 2.1 : topY - 1.05;
        const boxRadial = tierCount > 1 ? startRadius + boxTier * tierRun + 1.5 : outerRadius - 1.8;
        for (let suite = 0; suite < boxCount; suite += 1) {
          const along = -halfSpan + (suite + 1) * (span / (boxCount + 1));
          if (longSide) {
            const suiteGlass = new THREE.Mesh(new THREE.BoxGeometry(Math.max(2.2, span / (boxCount + 1) * 0.82), 2.2, 1.75), glass);
            suiteGlass.position.set(along, boxY, sign * boxRadial);
            group.add(suiteGlass);
            addBox(Math.max(2.2, span / (boxCount + 1) * 0.82), 0.18, 2.05, along, boxY - 1.1, sign * boxRadial, "#d2bb76", group, 0.3);
          } else {
            const suiteGlass = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.2, Math.max(2.2, span / (boxCount + 1) * 0.82)), glass);
            suiteGlass.position.set(sign * boxRadial, boxY, along);
            group.add(suiteGlass);
            addBox(2.05, 0.18, Math.max(2.2, span / (boxCount + 1) * 0.82), sign * boxRadial, boxY - 1.1, along, "#d2bb76", group, 0.3);
          }
        }
      }

      // Preserve the saved bowl in match mode. The near-side roof skin is
      // opened as a broadcast cutaway so the camera can show the full pitch;
      // the stand, roof fascia and supporting trusses remain in view.
      if (roofType !== "Open sky") {
        const broadcastCutaway = mode === "match" && side === "south";
        // Cover the seating decks while leaving a clear central opening above the pitch.
        const lowestRoofTier = Math.max(0, tierCount - 2);
        const roofInner = Math.max(startRadius - 2, startRadius + lowestRoofTier * tierRun - 1.5);
        const roofOuter = outerRadius + Math.max(4.5, structure.overhang);
        const roofHeight = topY + 4.8;
        const roofRuns = [[deckBounds.min, deckBounds.max]];
        const roofRadius = (along: number, radial: number) =>
          stadiumCanopyRadius(design.profile, along, deckBounds, roofInner, roofOuter, radial);
        const roofY = (along: number, radial: number) => stadiumCanopyHeight({
          profile: design.profile, roof: roofType, along, halfSpan, radial, baseHeight: roofHeight,
          identity: { id: club.id, architecture: draft.architecture, side },
        });
        const finish = stadiumRoofFinish(club.id, draft.architecture, side, roofType, club.stadium.openedYear, club.reputation);
        const roofBeams: StructuralBeam[] = [];
        for (const [uStart, uEnd] of roofRuns) {
          const positions: number[] = [];
          const uvs: number[] = [];
          const indices: number[] = [];
          const alongSegments = 36;
          const radialSegments = 8;
          for (let alongIndex = 0; alongIndex <= alongSegments; alongIndex += 1) {
            const t = alongIndex / alongSegments;
            const along = uStart + (uEnd - uStart) * t;
            for (let radialIndex = 0; radialIndex <= radialSegments; radialIndex += 1) {
              const r = radialIndex / radialSegments;
              const radius = roofRadius(along, r);
              const height = roofY(along, r);
              const x = longSide ? along : sign * radius;
              const z = longSide ? sign * radius : along;
              positions.push(x, height, z);
              uvs.push(t * 1.15 + finish.panelOffset, r * 0.9);
            }
          }
          for (let alongIndex = 0; alongIndex < alongSegments; alongIndex += 1) {
            for (let radialIndex = 0; radialIndex < radialSegments; radialIndex += 1) {
              const a = alongIndex * (radialSegments + 1) + radialIndex;
              const b = a + radialSegments + 1;
              indices.push(a, b, a + 1, b, b + 1, a + 1);
            }
          }
          const canopyGeometry = new THREE.BufferGeometry();
          canopyGeometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
          canopyGeometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
          canopyGeometry.setIndex(indices);
          canopyGeometry.computeVertexNormals();
          const canopyMaterial = new THREE.MeshPhysicalMaterial({
            color: finish.color,
            map: getRoofPanelTexture(roofType),
            metalness: finish.metalness,
            roughness: finish.roughness,
            envMapIntensity: 0.7,
            clearcoat: roofType === "Glazed shell" ? 0.62 : 0.24,
            clearcoatRoughness: roofType === "Glazed shell" ? 0.2 : 0.36,
            side: THREE.DoubleSide,
            transparent: false,
            opacity: 1,
            emissive: "#000000",
            emissiveIntensity: 0,
          });
          const canopy = new THREE.Mesh(canopyGeometry, canopyMaterial);
          canopy.castShadow = true;
          canopy.receiveShadow = true;
          if (!broadcastCutaway) group.add(canopy);
          const structureKind = getRoofStructure(club.id, draft.architecture, side, design.profile, roofType);
          if (!broadcastCutaway) for (const ribIndex of [-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6]) {
            const ribT = ribIndex * 0.075;
            const along = ribT * span;
            if (along < deckBounds.min || along > deckBounds.max) continue;
            const joint = ([offset, radial, height]: RoofJoint) => {
              const position = along + offset;
              const radius = roofRadius(position, radial);
              return new THREE.Vector3(longSide ? position : sign * radius, roofY(position, radial) + height,
                longSide ? sign * radius : position);
            };
            for (const [a, b, thickness] of roofStructureMembers(structureKind))
              roofBeams.push({ from: joint(a), to: joint(b), thickness, color: structureKind === "cable" || structureKind === "tension-ring" ? "#859394" : "#77877d" });
          }
          if (!broadcastCutaway && structureKind === "lattice") {
            // Tubular longitudinal trusses carry the radial frames. Follow the
            // roof surface at every joint so the web stays under curved roofs.
            const joint = (along: number, radial: number, offset: number) => {
              const radius = roofRadius(along, radial);
              return new THREE.Vector3(longSide ? along : sign * radius, roofY(along, radial) + offset,
                longSide ? sign * radius : along);
            };
            const bays = Math.max(6, Math.round((uEnd - uStart) / 9));
            for (const radial of [.28, .85]) for (let bay = 0; bay < bays; bay++) {
              const a = uStart + (uEnd - uStart) * bay / bays;
              const b = uStart + (uEnd - uStart) * (bay + 1) / bays;
              const upperA = joint(a, radial, -.25), upperB = joint(b, radial, -.25);
              const lowerA = joint(a, radial, -1.7), lowerB = joint(b, radial, -1.7);
              roofBeams.push({ from: upperA, to: upperB, thickness: .24, color: "#a5b0ab" },
                { from: lowerA, to: lowerB, thickness: .2, color: "#87958e" },
                { from: bay % 2 ? upperA : lowerA, to: bay % 2 ? lowerB : upperB, thickness: .11, color: "#95a29b" });
            }
          }
          if (!broadcastCutaway && structureKind === "tension-ring") {
            // Continuous inner tension and outer compression rings follow the
            // actual canopy surface, joined by radial membrane cables.
            const ringPoint = (along: number, radial: number) => {
              const radius = roofRadius(along, radial);
              return new THREE.Vector3(longSide ? along : sign * radius, roofY(along, radial) - .2,
                longSide ? sign * radius : along);
            };
            for (const radial of [0, 1]) for (let segment = 0; segment < 20; segment++) {
              const a = uStart + (uEnd - uStart) * segment / 20;
              const b = uStart + (uEnd - uStart) * (segment + 1) / 20;
              roofBeams.push({ from: ringPoint(a, radial), to: ringPoint(b, radial),
                thickness: radial === 0 ? .24 : .42, color: radial === 0 ? "#a0aaa7" : "#71817f" });
            }
            // Crossed radial cables brace the membrane between neighbouring frames.
            for (let segment = 0; segment < 12; segment++) {
              const a = uStart + (uEnd - uStart) * segment / 12;
              const b = uStart + (uEnd - uStart) * (segment + 1) / 12;
              roofBeams.push({ from: ringPoint(a, 0), to: ringPoint(b, 1), thickness: .075, color: "#a2aaa5" },
                { from: ringPoint(a, 1), to: ringPoint(b, 0), thickness: .075, color: "#a2aaa5" });
            }
          }
          if (!broadcastCutaway && structureKind === "twin-span") {
            // Paired longitudinal roof girders with triangulated webs, seated on
            // the radial frames. Batch the members with the other roof steel.
            const girderPoint = (along: number, radial: number, offset: number) => {
              const radius = roofRadius(along, radial);
              return new THREE.Vector3(longSide ? along : sign * radius, roofY(along, radial) + offset,
                longSide ? sign * radius : along);
            };
            for (const radial of [.24, .78]) for (let segment = 0; segment < 16; segment++) {
              const a = uStart + (uEnd - uStart) * segment / 16;
              const b = uStart + (uEnd - uStart) * (segment + 1) / 16;
              const upperA = girderPoint(a, radial, -.28), upperB = girderPoint(b, radial, -.28);
              const lowerA = girderPoint(a, radial, -2.1), lowerB = girderPoint(b, radial, -2.1);
              roofBeams.push({ from: upperA, to: upperB, thickness: .26, color: "#aab4b0" },
                { from: lowerA, to: lowerB, thickness: .24, color: "#889994" },
                { from: segment % 2 ? lowerA : upperA, to: segment % 2 ? upperB : lowerB, thickness: .14, color: "#91a39e" },
                { from: upperA, to: lowerA, thickness: .13, color: "#91a39e" });
            }
            // Splayed end bearings carry the primary girders down to the
            // exterior foundations, clear of the seating and the pitch.
            const bearingPoint = (along: number, radius: number, y: number) =>
              new THREE.Vector3(longSide ? along : sign * radius, y, longSide ? sign * radius : along);
            for (const end of [uStart, uEnd]) {
              const inward = end === uStart ? 1 : -1;
              const bearing = girderPoint(end, .78, -1.1);
              for (const spread of [-1.8, 1.8]) {
                const foot = bearingPoint(end + spread, roofOuter + 2.1, .25);
                roofBeams.push({ from: foot, to: bearing, thickness: .42, color: "#899a96" });
              }
              roofBeams.push({ from: bearingPoint(end + inward * 3, roofOuter + 2.1, .25),
                to: girderPoint(end, .24, -1.1), thickness: .29, color: "#899a96" });
            }
          }
          if (!broadcastCutaway) {
            // Longitudinal purlins connect the portal frames and expose the
            // roof's real steelwork below the cladding. Their positions follow
            // the chosen roof profile and saved stand geometry.
            const roofPoint = (along: number, radial: number) => {
              const radius = roofRadius(along, radial);
              const y = roofY(along, radial);
              return new THREE.Vector3(longSide ? along : sign * radius, y - 0.12, longSide ? sign * radius : along);
            };
            const railParts: { matrix: THREE.Matrix4; color: string }[] = [];
            const railTransform = new THREE.Object3D();
            for (let rail = 0; rail <= 5; rail += 1) {
              const radial = rail / 5;
              for (let segment = 0; segment < 12; segment++) {
                const a = roofPoint(uStart + (uEnd - uStart) * segment / 12, radial);
                const b = roofPoint(uStart + (uEnd - uStart) * (segment + 1) / 12, radial);
                const direction = b.clone().sub(a);
                const length = direction.length();
                if (length < .001) continue;
                railTransform.position.copy(a).add(b).multiplyScalar(.5);
                railTransform.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
                const thickness = rail === 0 || rail === 5 ? .18 : .12;
                railTransform.scale.set(thickness, length, thickness);
                railTransform.updateMatrix();
                railParts.push({ matrix: railTransform.matrix.clone(), color: rail % 2 ? "#83928a" : "#718078" });
              }
            }
            const rails = new THREE.InstancedMesh(new THREE.CylinderGeometry(.58, 1, 1, 7), new THREE.MeshStandardMaterial({ roughness: .43, metalness: .55 }), railParts.length);
            railParts.forEach((part, i) => { rails.setMatrixAt(i, part.matrix); rails.setColorAt(i, new THREE.Color(part.color)); });
            rails.castShadow = true;
            group.add(rails);
          }
        }
        const roofStructure = createStructuralBeamBatch(roofBeams);
        if (roofStructure) group.add(roofStructure);
        if (!broadcastCutaway) {
          const fasciaColor = new THREE.Color("#354650").lerp(vividClubPrimary, 0.1).getStyle();
          // Follow the canopy edge instead of bridging its curves with a flat bar.
          const fasciaStrip = (offset: number, depth: number, color: string) => {
            const points: number[] = [], indices: number[] = [];
            for (let i = 0; i <= 36; i++) {
              const along = deckBounds.min + deckSpan * i / 36;
              const y = roofY(along, 0) + offset;
              const edge = roofRadius(along, 0) + 0.7;
              const x = longSide ? along : sign * edge;
              const z = longSide ? sign * edge : along;
              points.push(x, y, z, x, y - depth, z);
              if (i < 36) { const a = i * 2; indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
            }
            const geometry = new THREE.BufferGeometry();
            geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
            geometry.setIndex(indices); geometry.computeVertexNormals();
            group.add(new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness: .45, metalness: .2, side: THREE.DoubleSide })));
          };
          fasciaStrip(.12, .72, fasciaColor);
          fasciaStrip(-.60, .16, clubSeatAccent.getStyle());
        }
        // Real roof-mounted floodlight banks give the saved ground a clear
        // stadium silhouette and make its stand-specific roof design visible
        // in the broadcast view. Keep each unit attached to the roof edge.
        if (draft.floodlights > 0 && !broadcastCutaway) {
          const lampCount = Math.max(8, Math.min(16, Math.round(span / 8)));
          const housingMaterial = material("#28353a", 0.35, 0.62);
          const lensMaterial = new THREE.MeshBasicMaterial({ color: "#fff1c7", toneMapped: false });
          for (let lamp = 0; lamp < lampCount; lamp += 1) {
            const along = -halfSpan + ((lamp + 0.5) * span) / lampCount;
            if (along < deckBounds.min || along > deckBounds.max) continue;
            const lampRadius = roofRadius(along, 0) + 0.9;
            const housing = new THREE.Mesh(
              new THREE.BoxGeometry(longSide ? 2.2 : 0.72, 0.42, longSide ? 0.72 : 2.2),
              housingMaterial,
            );
            housing.position.set(
              longSide ? along : sign * lampRadius,
              roofY(along, 0) - 0.28,
              longSide ? sign * lampRadius : along,
            );
            housing.castShadow = true;
            group.add(housing);
            const lens = new THREE.Mesh(
              new THREE.BoxGeometry(longSide ? 1.68 : 0.08, 0.06, longSide ? 0.08 : 1.68),
              lensMaterial,
            );
            lens.position.set(housing.position.x, roofY(along, 0) - 0.51, housing.position.z);
            group.add(lens);
          }
          const floodlight = new THREE.SpotLight(
            "#fff0ce",
            Math.min(30, 12 + draft.floodlights * 2.6),
            190,
            Math.PI / 4.4,
            0.58,
            1.1,
          );
          floodlight.position.set(longSide ? 0 : sign * (roofInner + 1), roofHeight - 0.4, longSide ? sign * (roofInner + 1) : 0);
          // Aim every bank into the playing area, not back through its stand.
          floodlight.target.position.set(longSide ? 0 : -sign * 16, 0.22, longSide ? -sign * 11 : 0);
          floodlight.castShadow = false;
          scene.add(floodlight, floodlight.target);
        }
      }
      if (side === "north" && draft.scoreboardLevel > 0) {
        const screenWidth = 15 + Math.min(5, draft.scoreboardLevel * 0.42);
        const screenHeight = 4.7 + Math.min(1.2, draft.scoreboardLevel * 0.14);
        // Suspend the display just inside the north roofline, facing the pitch.
        // The old outer-radius placement sat behind the seats and crossed the
        // stand structure, making it read as an exterior sign.
        const screenRoofHeight = topY + 4.8;
        const screenY = screenRoofHeight - screenHeight * 0.5 - 0.5;
        const screenZ = sign * (startRadius - 3.2);
        const anchorY = screenRoofHeight - 0.25;
        addBox(screenWidth + 0.8, screenHeight + 0.65, 0.9, 0, screenY, screenZ, "#16232a", group, 0.32);
        for (const postX of [-screenWidth * 0.45, screenWidth * 0.45]) {
          beam(new THREE.Vector3(postX, screenY + screenHeight * 0.45, screenZ), new THREE.Vector3(postX, anchorY, screenZ), 0.18, "#86918c", group);
        }
        addBox(screenWidth + 1.2, 0.22, 1.1, 0, screenY - screenHeight * 0.52, screenZ, club.colors[0], group, 0.38);
        const screenMap = labelTexture(mode === "match" ? `${club.stadium.name} · MATCHDAY` : `${club.name} · ${draft.scoreboardLevel} HD`, "#07151d");
        const screenFace = new THREE.Mesh(new THREE.PlaneGeometry(screenWidth, screenHeight), new THREE.MeshBasicMaterial({ map: screenMap, side: THREE.DoubleSide, toneMapped: false }));
        // The board face must point into the bowl: the north stand looks south,
        // and the south stand looks north.
        screenFace.position.set(0, screenY, screenZ - sign * 0.68);
        if (sign > 0) screenFace.rotation.y = Math.PI;
        group.add(screenFace);
      }
      // Give each stand a forgiving invisible pick surface around its seating
      // bank. Small roof/facade details are difficult ray targets on laptop
      // screens, so users can now click anywhere over the stand to edit it.
      addStadiumConstructionDetails({ parent: group, id: club.id, openedYear: club.stadium.openedYear, reputation: club.reputation, architecture: draft.architecture, side, profile: design.profile, span, outerRadius, topY, facadeHeight, roof: roofType, facade: facadeType, primary: club.colors[0], accent: club.colors[1], connected: deckBounds });
      const pickRadialDepth = outerRadius + Math.max(4.5, structure.overhang) - startRadius + 5;
      const pickMaterial = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0, colorWrite: false, depthWrite: false, side: THREE.DoubleSide });
      const standPickSurface = new THREE.Mesh(
        new THREE.BoxGeometry(longSide ? span + 8 : pickRadialDepth, topY + 10, longSide ? pickRadialDepth : span + 8),
        pickMaterial,
      );
      standPickSurface.position.set(
        longSide ? 0 : sign * (startRadius + pickRadialDepth / 2),
        (topY + 10) / 2,
        longSide ? sign * (startRadius + pickRadialDepth / 2) : 0,
      );
      standPickSurface.userData.standPickSurface = true;
      standPickSurfaces.push(standPickSurface);
      group.add(standPickSurface);
      scene.add(group);
    };
    (["north", "east", "south", "west"] as const).forEach(makeStand);

    let advanceRoof = () => false;
    if (retractableOwner && mode === "facilities") {
      const sides = ["north", "east", "south", "west"] as const;
      const height = Math.max(...sides.map(side => {
        const profile = getStandDesign(draft.standDesigns[side]).profile;
        const structure = STAND_STRUCTURES[profile];
        const rise = getStandRowCount(profile, defaultStandRows) * structure.riserHeight;
        const tierRise = rise + (compactGround ? 3.1 : draft.capacity <= 16_000 ? 3.8 : draft.capacity >= 30_000 ? 4.8 : 4.2);
        return 1.7 + (Math.max(1, Math.min(getStandMaxTiers(draft.standDesigns[side]), tiers[side])) - 1) * tierRise + rise;
      })) + 7;
      const roofGroup = new THREE.Group();
      const alongX = retractableOwner === "north" || retractableOwner === "south";
      // Paired guide rails carry the moving leaves across the pitch opening.
      for (const edge of [-1, 1]) {
        addBox(alongX ? .48 : 238, .48, alongX ? 166 : .48,
          alongX ? edge * 59.5 : 0, height - .3, alongX ? 0 : edge * 41.5, "#66777d", roofGroup, .4);
      }
      const leaves = getRetractableRoofSlats(retractableOwner, 1).map(({ bounds: panel }) => {
        const width = panel.maxX - panel.minX, depth = panel.maxZ - panel.minZ;
        const leaf = new THREE.Group();
        roofGroup.add(leaf);
        addBox(width, .42, depth, 0, 0, 0, "#84949b", leaf, .35);
        for (let rib = 1; rib < 16; rib++) {
          const rx = alongX ? -width / 2 + width * rib / 16 : 0;
          const rz = alongX ? 0 : -depth / 2 + depth * rib / 16;
          addBox(alongX ? .22 : width, .2, alongX ? depth : .22, rx, .31, rz, "#b1bbbc", leaf, .4);
        }
        return { leaf };
      });
      let fraction = roofTargetRef.current;
      let lastRoofFrame = performance.now();
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
      const positionLeaves = () => getRetractableRoofSlats(retractableOwner, fraction).forEach(({ bounds: panel, lift }, index) => {
        const { leaf } = leaves[index];
        leaf.position.set((panel.minX + panel.maxX) / 2, height + lift, (panel.minZ + panel.maxZ) / 2);
      });
      positionLeaves();
      advanceRoof = () => {
        const now = performance.now();
        const step = reducedMotion.matches ? 1 : Math.min(.1, Math.max(0, (now - lastRoofFrame) / 1000)) / 1.8;
        lastRoofFrame = now;
        const target = roofTargetRef.current;
        fraction = target > fraction ? Math.min(target, fraction + step) : Math.max(target, fraction - step);
        positionLeaves();
        return fraction !== target;
      };
      updateRoofRef.current = () => { lastRoofFrame = performance.now(); invalidateScene(); };
      scene.add(roofGroup);
    }

    for (const end of [-1, 1]) {
      const dugoutZ = end * 39.1;
      addBox(16.5, 0.3, 2.7, 0, 2.25, dugoutZ, glass, scene, 0.32);
      addBox(17, 0.28, 3.1, 0, 2.5, dugoutZ, "#31433a", scene, 0.42);
      for (const support of [-7.6, 7.6]) beam(new THREE.Vector3(support, 0.15, dugoutZ), new THREE.Vector3(support, 2.45, dugoutZ), 0.16, "#aab4a4");
      addBox(17.2, 0.2, 3.2, 0, 2.55, dugoutZ, club.colors[0], scene, 0.36);
      for (let seat = -6; seat <= 6; seat += 1) {
        addBox(0.92, 0.12, 0.32, seat * 1.15, 0.74, dugoutZ, "#d5d5c4", scene, 0.4);
        addBox(0.92, 0.52, 0.18, seat * 1.15, 1.02, dugoutZ - end * 0.38, club.colors[seat % 2 ? 0 : 1], scene, 0.48);
      }
      for (const flagX of [-52.5, 52.5]) {
        const flagZ = end * 33.7;
        addBox(0.08, 1.7, 0.08, flagX, 0.86, flagZ, "#ece9d8", scene, 0.5);
        addBox(0.86, 0.55, 0.08, flagX + (flagX < 0 ? 0.4 : -0.4), 1.48, flagZ, club.colors[0], scene, 0.42);
      }
    }

    const cornerKeys = [
      ["northWest", Math.PI / 2, Math.PI], ["northEast", 0, Math.PI / 2],
      ["southEast", Math.PI * 1.5, Math.PI * 2], ["southWest", Math.PI, Math.PI * 1.5],
    ] as const;
    cornerKeys.forEach(([corner, start, end]) => {
      if (!draft.cornerStands[corner]) return;
      const group = new THREE.Group();
      const adjacentSides = { northWest: ["north", "west"], northEast: ["north", "east"], southEast: ["south", "east"], southWest: ["south", "west"] } as const;
      const [firstSide, secondSide] = adjacentSides[corner];
      group.userData.standSide = firstSide;
      group.userData.corner = corner;
      group.userData.cornerStart = start;
      group.userData.cornerEnd = end;
      group.userData.cornerCenter = [corner.includes("West") ? -48 : 48, corner.includes("north") ? -30 : 30];
      group.userData.cornerSides = corner === "northWest" ? ["north", "west"]
        : corner === "northEast" ? ["east", "north"]
        : corner === "southEast" ? ["south", "east"]
        : ["west", "south"];
      const [firstSeatSide, secondSeatSide] = group.userData.cornerSides as [StandSide, StandSide];
      const firstAdjacentSeatPalette = getStadiumSeatPalette(draft.standSeatColors[firstSeatSide], cornerClubPrimary);
      const secondAdjacentSeatPalette = getStadiumSeatPalette(draft.standSeatColors[secondSeatSide], cornerClubPrimary);
      standPickTargets.push(group);
      const cornerDesign = getStandDesign(draft.cornerStandDesigns?.[corner] ?? "curved-corner");
      const cornerIsMatched = cornerDesign.id === "matched-bowl-corner";
      const cornerIsBrick = cornerDesign.profile === "heritage" || cornerDesign.profile === "brick-pavilion";
      const cornerIsGlass = cornerDesign.profile === "glass" || cornerDesign.profile === "hospitality" || cornerDesign.profile === "asymmetric";
      const facadeColor: Record<string, string> = { "Brick & stone": "#986447", "Curtain glass": "#607a80", "Ribbed metal": "#536570", "Exposed concrete": "#837d70", "Open terrace": "#858778" };
      const firstFacade = draft.standFacades[firstSide];
      const secondFacade = draft.standFacades[secondSide];
      const matchedFacadeBase = new THREE.Color(facadeColor[firstFacade]).lerp(new THREE.Color(facadeColor[secondFacade]), 0.5);
      const cornerBase = cornerIsMatched ? matchedFacadeBase : cornerIsBrick ? new THREE.Color("#a16b42") : cornerIsGlass ? new THREE.Color("#547880") : new THREE.Color("#78847a");
      const centerX = corner.includes("West") ? -48 : 48;
      const centerZ = corner.includes("north") ? -30 : 30;
      const cornerSeats: THREE.Matrix4[] = [];
      const cornerColors: THREE.Color[] = [];
      const dummy = new THREE.Object3D();
      // The angular order can differ from the selection order.
      // Match the deck height at each physical end of the arc.
      const firstProfile = getStandDesign(draft.standDesigns[firstSeatSide]).profile;
      const secondProfile = getStandDesign(draft.standDesigns[secondSeatSide]).profile;
      const firstStructure = STAND_STRUCTURES[firstProfile];
      const secondStructure = STAND_STRUCTURES[secondProfile];
      // All corner styles use the neighbouring stand structure as their seat
      // datum. Applying this only to the dedicated matched-bowl design made
      // the other corners climb above shorter adjacent stands and packed their
      // seats together at the joins when the two sides had different tiers.
      const cornerRows = Math.round((getStandRowCount(firstProfile, defaultStandRows) + getStandRowCount(secondProfile, defaultStandRows)) / 2);
      const cornerRowRun = (firstStructure.treadDepth + secondStructure.treadDepth) / 2;
      const cornerRowRise = (firstStructure.riserHeight + secondStructure.riserHeight) / 2;
      const cornerTierRun = cornerRows * cornerRowRun + (compactGround ? 2.5 : draft.capacity >= 30_000 ? 4.5 : 3.8);
      const cornerTierRise = cornerRows * cornerRowRise + (compactGround ? 3.1 : draft.capacity <= 16_000 ? 3.8 : draft.capacity >= 30_000 ? 4.8 : 4.2);
      const cornerTierBands = getMatchedCornerTierBands(tiers[firstSeatSide], tiers[secondSeatSide]);
      const countTiers = Math.max(...cornerTierBands.map((band) => band.tierCount));
      const cornerDeck = (side: StandSide) => {
        const profile = getStandDesign(draft.standDesigns[side]).profile;
        const structure = STAND_STRUCTURES[profile];
        const rows = getStandRowCount(profile, defaultStandRows);
        return {
          rows, run: rows * structure.treadDepth,
          rise: rows * structure.riserHeight,
          tierRun: rows * structure.treadDepth + (compactGround ? 2.5 : draft.capacity >= 30_000 ? 4.5 : 3.8),
          tierRise: rows * structure.riserHeight + (compactGround ? 3.1 : draft.capacity <= 16_000 ? 3.8 : draft.capacity >= 30_000 ? 4.8 : 4.2),
        };
      };
      const startDeck = cornerDeck(firstSeatSide);
      const endDeck = cornerDeck(secondSeatSide);
      const lerp = interpolateCorner;
      const deckPoint = (progress: number, tier: number, row: number, edge = 0) => {
        const angle = start + (end - start) * progress;
        const { radius, height: y } = getCornerDeckSection(startDeck, endDeck, progress, tier, row, cornerRows, edge);
        return new THREE.Vector3(centerX + radius * Math.cos(angle), y, centerZ - radius * Math.sin(angle));
      };
      for (const [bandIndex, band] of cornerTierBands.entries()) {
        const bandStart = start + (end - start) * band.startProgress;
        const bandEnd = start + (end - start) * band.endProgress;
        for (let tier = 0; tier < band.tierCount; tier += 1) {
          const shell = new THREE.Mesh(createCornerDeckShell(deckPoint, tier, cornerRows, band.startProgress, band.endProgress,
            bandIndex === 0 || cornerTierBands[bandIndex - 1].tierCount <= tier,
            bandIndex === cornerTierBands.length - 1 || cornerTierBands[bandIndex + 1].tierCount <= tier),
            new THREE.MeshStandardMaterial({ color: "#79766b", roughness: .88, side: THREE.DoubleSide }));
          shell.castShadow = true; shell.receiveShadow = true; group.add(shell);
          for (let row = 0; row < cornerRows; row += 1) {
            if (draft.seats) {
              const radius = 11.5 + tier * cornerTierRun + (row + 0.5) / cornerRows * (startDeck.run + endDeck.run) / 2;
              // Keep a fixed chair pitch as a corner narrows so both side
              // connections end on complete seats instead of colliding rows.
              const seatCount = Math.max(1, Math.floor((bandEnd - bandStart) * radius / 1.04));
              for (let seat = 0; seat < seatCount; seat += 1) {
                const angle = bandStart + (bandEnd - bandStart) * (seat + 0.5) / seatCount;
                const progress = band.startProgress + (band.endProgress - band.startProgress) * (seat + 0.5) / seatCount;
                const point = deckPoint(progress, tier, row + 0.5);
                const y = deckPoint(progress, tier, row).y + 0.18;
                dummy.position.set(point.x, y, point.z);
                dummy.lookAt(0, y, 0);
                dummy.scale.set(0.92, 1.08, 0.9);
                dummy.updateMatrix();
                cornerSeats.push(dummy.matrix.clone());
                const adjacentPalette = band.startProgress + (band.endProgress - band.startProgress) * (seat + 0.5) / seatCount < 0.5
                  ? firstAdjacentSeatPalette : secondAdjacentSeatPalette;
                cornerColors.push(adjacentPalette[(Math.floor(seat / Math.max(1, Math.floor(seatCount / 4))) + tier + (row % 3 === 0 ? 1 : 0)) % adjacentPalette.length]);
              }
            } else if (row % 2 === 0) {
              for (let rail = 0; rail < 8; rail += 1) {
                const angle = bandStart + (bandEnd - bandStart) * (rail + 0.5) / 8;
                const point = deckPoint((angle - start) / (end - start), tier, row + 0.5);
                const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.94, 6), material("#d9b45f", 0.4, 0.38));
                post.position.set(point.x, point.y + 0.48, point.z);
                group.add(post);
              }
            }
          }
        }
      }
      if (cornerSeats.length) {
        const cornerSeatMaterial = seatMaterial.clone();
        cornerSeatMaterial.emissive.copy(firstAdjacentSeatPalette[1]).lerp(secondAdjacentSeatPalette[1], 0.5);
        cornerSeatMaterial.emissiveIntensity = 0.35;
        const seats = new THREE.InstancedMesh(seatGeometry, cornerSeatMaterial, cornerSeats.length);
        cornerSeats.forEach((matrix, index) => { seats.setMatrixAt(index, matrix); seats.setColorAt(index, cornerColors[index]); });
        seats.instanceMatrix.needsUpdate = true;
        if (seats.instanceColor) seats.instanceColor.needsUpdate = true;
        seats.castShadow = true;
        group.add(seats);
      }
      const topY = 1.7 + (countTiers - 1) * cornerTierRise + cornerRows * cornerRowRise;
      const outerRadius = 12 + (countTiers - 1) * cornerTierRun + cornerRows * cornerRowRun;
      const wallSteps = 36;
      const wallRadius = outerRadius + 2.6;
      const arcPoint = (angle: number, y: number, radius = wallRadius, tierCount?: number) => {
        const progress = THREE.MathUtils.clamp((angle - start) / (end - start), 0, 1);
        const edge = deckPoint(progress, (tierCount ?? cornerTierAt(cornerTierBands, progress)) - 1, cornerRows);
        const edgeRadius = Math.hypot(edge.x - centerX, edge.z - centerZ);
        const fittedRadius = edgeRadius + 2.6 + (radius - wallRadius);
        return new THREE.Vector3(centerX + fittedRadius * Math.cos(angle), y, centerZ - fittedRadius * Math.sin(angle));
      };
      const bandGeometry = (bottom: number, top: number, sectorStart = start, sectorEnd = end, offset = 0, tierCount?: number) => {
        const positions: number[] = [];
        const indices: number[] = [];
        for (let step = 0; step <= wallSteps; step += 1) {
          const angle = sectorStart + (sectorEnd - sectorStart) * step / wallSteps;
          const point = arcPoint(angle, bottom, wallRadius + offset, tierCount);
          const back = arcPoint(angle, bottom, wallRadius + offset - .38, tierCount);
          positions.push(point.x, bottom, point.z, point.x, top, point.z,
            back.x, bottom, back.z, back.x, top, back.z);
          if (step < wallSteps) {
            const i = step * 4, n = i + 4;
            indices.push(i, n, i + 1, n, n + 1, i + 1, i + 2, i + 3, n + 2, n + 2, i + 3, n + 3,
              i + 1, n + 1, i + 3, n + 1, n + 3, i + 3, i, i + 2, n, n, i + 2, n + 2);
          }
          if (step === 0 || step === wallSteps) {
            const i = step * 4;
            indices.push(i, i + 1, i + 2, i + 2, i + 1, i + 3);
          }
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
        geometry.setIndex(indices);
        geometry.computeVertexNormals();
        return geometry;
      };
      const mullionMaterial = cornerIsBrick ? "#a88b6b" : cornerIsGlass ? "#bfd9d7" : cornerIsMatched ? cornerBase.clone().lerp(new THREE.Color("#d3ddd2"), 0.38).getStyle() : "#9ba99f";
      // Close the radial return where the outer wall steps between deck heights.
      for (let i = 1; i < cornerTierBands.length; i++) {
        const previous = cornerTierBands[i - 1], next = cornerTierBands[i];
        const progress = next.startProgress, angle = start + (end - start) * progress;
        const a = arcPoint(angle, 0, wallRadius - .42, previous.tierCount);
        const b = arcPoint(angle, 0, wallRadius - .42, next.tierCount);
        const length = a.distanceTo(b);
        if (length < .01) continue;
        const height = Math.max(deckPoint(progress, previous.tierCount - 1, cornerRows).y,
          deckPoint(progress, next.tierCount - 1, cornerRows).y) + .5;
        const panel = new THREE.Mesh(new THREE.BoxGeometry(length + .4, height - .45, .45),
          new THREE.MeshStandardMaterial({ color: cornerBase, roughness: .85 }));
        panel.position.set((a.x + b.x) / 2, (height + .45) / 2, (a.z + b.z) / 2);
        panel.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
        panel.castShadow = true; panel.receiveShadow = true; group.add(panel);
      }
      for (const band of cornerTierBands) {
        const bandStart = start + (end - start) * band.startProgress;
        const bandEnd = start + (end - start) * band.endProgress;
        const bandTopY = Math.max(deckPoint(band.startProgress, band.tierCount - 1, cornerRows).y, deckPoint(band.endProgress, band.tierCount - 1, cornerRows).y) + 0.2;
        const glassTop = Math.max(5.8, bandTopY - 1.1);
        // Continuous opaque backing closes the facade from ground to parapet.
        const backing = new THREE.Mesh(bandGeometry(.45, bandTopY + .5, bandStart, bandEnd, -.42, band.tierCount),
          new THREE.MeshStandardMaterial({ color: cornerBase, roughness: .85, side: THREE.DoubleSide }));
        backing.castShadow = true; backing.receiveShadow = true; group.add(backing);
        const segmentCount = Math.max(2, Math.ceil(wallSteps * (band.endProgress - band.startProgress)));
        // A linked corner inherits each adjoining stand's actual facade. Older
        // brick ends and exposed terraces should not become glass rotundas.
        const panels: { matrix: THREE.Matrix4; color: string }[] = [];
        const panelTransform = new THREE.Object3D();
        for (let step = 0; step < segmentCount; step++) {
          const progress = band.startProgress + (band.endProgress - band.startProgress) * (step + .5) / segmentCount;
          const envelope = getCornerEnvelope({ matched: cornerIsMatched, profile: cornerDesign.profile,
            first: draft.standFacades[firstSeatSide], second: draft.standFacades[secondSeatSide], progress });
          const a0 = bandStart + (bandEnd - bandStart) * step / segmentCount;
          const a1 = bandStart + (bandEnd - bandStart) * (step + 1) / segmentCount;
          const a = arcPoint(a0, 0, wallRadius + .08, band.tierCount);
          const b = arcPoint(a1, 0, wallRadius + .08, band.tierCount);
          const midpoint = arcPoint((a0 + a1) / 2, 0, wallRadius + .08, band.tierCount);
          const width = a.distanceTo(b);
          const angle = Math.atan2(-(b.z - a.z), b.x - a.x);
          const addPanel = (y: number, w: number, h: number, depth: number, outward: number, color: string) => {
            const normal = new THREE.Vector3(midpoint.x - centerX, 0, midpoint.z - centerZ).normalize();
            panelTransform.position.copy(midpoint).addScaledVector(normal, outward);
            panelTransform.position.y = y;
            panelTransform.rotation.set(0, angle, 0);
            panelTransform.scale.set(w, h, depth);
            panelTransform.updateMatrix();
            panels.push({ matrix: panelTransform.matrix.clone(), color });
          };
          const height = Math.max(.6, glassTop - 5.2);
          if (envelope.open) {
            addPanel(5.35, width, .25, .5, 0, envelope.frame);
            addPanel(glassTop, width, .22, .45, 0, envelope.frame);
          } else {
            addPanel(5.2 + height / 2, width * 1.02, height, .38, 0, envelope.wall);
            const floors = Math.max(1, Math.floor(height / 3));
            for (let floor = 0; floor < floors; floor++) {
              const floorHeight = height / floors;
              addPanel(5.2 + floorHeight * (floor + .5), width * envelope.windowWidth,
                floorHeight * envelope.windowHeight, .12, .24, envelope.facade === "Brick & stone" ? "#394e50" : "#67848a");
              if (envelope.facade !== "Curtain glass")
                addPanel(5.2 + floorHeight * (floor + .5) - floorHeight * envelope.windowHeight / 2,
                  width * (envelope.windowWidth + .08), .15, .5, .25, envelope.frame);
            }
          }
        }
        if (panels.length) {
          const wall = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1),
            new THREE.MeshStandardMaterial({ roughness: .68, metalness: .12 }), panels.length);
          panels.forEach((panel, index) => { wall.setMatrixAt(index, panel.matrix); wall.setColorAt(index, new THREE.Color(panel.color)); });
          wall.castShadow = true; wall.receiveShadow = true; group.add(wall);
        }

        for (let step = 0; step <= segmentCount; step += 3) {
          const angle = bandStart + (bandEnd - bandStart) * step / segmentCount;
          const progress = band.startProgress + (band.endProgress - band.startProgress) * step / segmentCount;
          const envelope = getCornerEnvelope({ matched: cornerIsMatched, profile: cornerDesign.profile,
            first: draft.standFacades[firstSeatSide], second: draft.standFacades[secondSeatSide], progress });
          beam(arcPoint(angle, 4.8, wallRadius + 0.2, band.tierCount), arcPoint(angle, glassTop + 0.3, wallRadius + 0.2, band.tierCount),
            envelope.open ? .18 : .28, envelope.frame, group);
        }
        for (const y of [4.9, glassTop + 0.35]) {
          for (let step = 0; step < segmentCount; step += 1) {
            const a0 = bandStart + (bandEnd - bandStart) * step / segmentCount;
            const a1 = bandStart + (bandEnd - bandStart) * (step + 1) / segmentCount;
            beam(arcPoint(a0, y, wallRadius + 0.22, band.tierCount), arcPoint(a1, y, wallRadius + 0.22, band.tierCount), 0.3, mullionMaterial, group);
          }
        }
        const parapet = new THREE.Mesh(bandGeometry(glassTop + 0.65, bandTopY + 0.5, bandStart, bandEnd, 0, band.tierCount), new THREE.MeshStandardMaterial({ color: cornerIsBrick ? "#9a7858" : cornerIsGlass ? "#769397" : cornerIsMatched ? cornerBase.clone().lerp(new THREE.Color("#b4beb5"), 0.3) : "#7b8a80", roughness: .56, side: THREE.DoubleSide }));
        parapet.castShadow = true;
        group.add(parapet);
      }
      const firstRoof = draft.standRoofs[firstSide];
      const secondRoof = draft.standRoofs[secondSide];
      const roofSide = firstRoof === "Open sky" ? secondSide : firstSide;
      const matchedCornerRoof = firstRoof === secondRoof ? firstRoof : firstRoof === "Open sky" ? secondRoof : secondRoof === "Open sky" ? firstRoof : "Continuous bowl";
      const cornerRoof = cornerIsMatched ? matchedCornerRoof : draft.standRoofs[roofSide];
      if (cornerRoof !== "Open sky") {
        const broadcastCornerCutaway = mode === "match" && (corner === "southEast" || corner === "southWest");
        const cornerFinish = stadiumRoofFinish(club.id, draft.architecture, roofSide, cornerRoof, club.stadium.openedYear, club.reputation);
        const cornerRoofBase = cornerIsMatched ? new THREE.Color(cornerFinish.color).lerp(cornerBase, 0.16) : new THREE.Color(cornerFinish.color);
        const cornerRoofColor = cornerRoofBase.getStyle();
        {
          const roofEnd = (side: StandSide, deck: ReturnType<typeof cornerDeck>) => {
            const profile = getStandDesign(draft.standDesigns[side]).profile;
            const long = side === "north" || side === "south";
            const baseSpan = long ? compactGround ? 108 : draft.capacity <= 16_000 ? 116 : draft.capacity >= 45_000 ? 140 : draft.capacity >= 30_000 ? 132 : 122
              : compactGround ? 70 : draft.capacity <= 16_000 ? 75 : draft.capacity >= 45_000 ? 88 : draft.capacity >= 30_000 ? 83 : 78;
            return { id: club.id, architecture: draft.architecture, side, profile, roof: draft.standRoofs[side], deck,
              tiers: tiers[side], halfSpan: baseSpan * STAND_STRUCTURES[profile].spanFactor / 2,
              along: long ? centerX : centerZ, overhang: STAND_STRUCTURES[profile].overhang };
          };
          const firstEnd = roofEnd(firstSeatSide, startDeck);
          const secondEnd = roofEnd(secondSeatSide, endDeck);
          const roofSurface = (progress: number, radial: number) => {
            const angle = start + (end - start) * progress;
            const { radius, height } = getCornerRoofSection(firstEnd, secondEnd, countTiers, progress, radial);
            return new THREE.Vector3(centerX + radius * Math.cos(angle), height, centerZ - radius * Math.sin(angle));
          };
          const band = { startProgress: 0, endProgress: 1 };
          const roofVertices: number[] = [];
          const roofUvs: number[] = [];
          const roofIndices: number[] = [];
          const segments = Math.max(2, Math.ceil(32 * (band.endProgress - band.startProgress)));
          const radialSegments = 6;
          for (let step = 0; step <= segments; step++) {
            const progress = lerp(band.startProgress, band.endProgress, step / segments);
            for (let radial = 0; radial <= radialSegments; radial++) {
              const point = roofSurface(progress, radial / radialSegments);
              roofVertices.push(point.x, point.y, point.z);
              roofUvs.push(progress + cornerFinish.panelOffset, radial / radialSegments);
              if (step < segments && radial < radialSegments) {
                const i = step * (radialSegments + 1) + radial;
                roofIndices.push(i, i + radialSegments + 1, i + 1, i + 1, i + radialSegments + 1, i + radialSegments + 2);
              }
            }
          }
          const roofGeometry = new THREE.BufferGeometry();
          roofGeometry.setAttribute("position", new THREE.Float32BufferAttribute(roofVertices, 3));
          roofGeometry.setAttribute("uv", new THREE.Float32BufferAttribute(roofUvs, 2));
          roofGeometry.setIndex(roofIndices);
          roofGeometry.computeVertexNormals();
          const canopy = new THREE.Mesh(roofGeometry, new THREE.MeshStandardMaterial({ color: cornerRoofColor, map: getRoofPanelTexture(cornerRoof), roughness: cornerFinish.roughness, metalness: cornerFinish.metalness, side: THREE.DoubleSide, transparent: false, opacity: 1 }));
          canopy.castShadow = true; canopy.receiveShadow = true;
          if (!broadcastCornerCutaway) group.add(canopy);
          if (!broadcastCornerCutaway) {
            // Batch curved rafters into one draw call per corner band.
            const rafters = new THREE.InstancedMesh(new THREE.CylinderGeometry(.19, .19, 1, 6),
              material("#71827a", .48, .3), 5 * radialSegments);
            const transform = new THREE.Object3D();
            const up = new THREE.Vector3(0, 1, 0);
            let instance = 0;
            for (let rib = 0; rib <= 4; rib++) {
              const progress = lerp(band.startProgress, band.endProgress, rib / 4);
              for (let radial = 0; radial < radialSegments; radial++) {
                const a = roofSurface(progress, radial / radialSegments);
                const b = roofSurface(progress, (radial + 1) / radialSegments);
                const direction = b.clone().sub(a);
                transform.position.copy(a).add(b).multiplyScalar(.5);
                transform.quaternion.setFromUnitVectors(up, direction.clone().normalize());
                transform.scale.set(1, direction.length(), 1);
                transform.updateMatrix();
                rafters.setMatrixAt(instance++, transform.matrix);
              }
            }
            rafters.castShadow = true;
            rafters.receiveShadow = true;
            group.add(rafters);
          }
        }
      }
      scene.add(group);
    });

    const digitalBoards = draft.ledBoardsLevel > 0;
    const boards = [
      // Place each display just inside the rail's inner face. A small positive
      // offset prevents the solid backing from covering the sponsor artwork.
      { width: 108, x: 0, z: -36.8, rotation: 0, faceX: 0, faceZ: -36.28 },
      { width: 108, x: 0, z: 36.8, rotation: Math.PI, faceX: 0, faceZ: 36.28 },
      { width: 70, x: -53.8, z: 0, rotation: Math.PI / 2, faceX: -53.28, faceZ: 0 },
      { width: 70, x: 53.8, z: 0, rotation: -Math.PI / 2, faceX: 53.28, faceZ: 0 },
    ];
    const advertising = [
      { title: club.sponsor?.trim() || `${club.city} Partners`, detail: "Official club partner" },
      { title: `${club.shortName} Tickets`, detail: "Home of the matchday" },
      { title: "Club Shop", detail: "Colours worn with pride" },
      { title: `${club.city} Businesses`, detail: "Proud to back the home side" },
      { title: "Matchday Hospitality", detail: "Make it a day to remember" },
      { title: `${club.stadium.name}`, detail: "Welcome to the ground" },
      { title: "Community Football", detail: "Together in our town" },
      { title: "Season Tickets", detail: "Your place in the stands" },
      { title: `${club.city} Travel`, detail: "Matchday travel partner" },
      { title: `${club.city} Electrical`, detail: "Local business partner" },
      { title: `${club.city} Building Society`, detail: "Community partner" },
      { title: `${club.city} Sports`, detail: "Supporting local football" },
    ];
    const clubAdSeed = [...club.id].reduce((hash, character) => Math.imul(hash ^ character.charCodeAt(0), 16777619), 2166136261) >>> 0;
    for (const [boardIndex, board] of boards.entries()) {
      const followsTouchline = board.rotation === 0 || board.rotation === Math.PI;
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(followsTouchline ? board.width : 0.92, 1.95, followsTouchline ? 0.92 : board.width),
        material("#18222a", 0.58, 0.14),
      );
      rail.position.set(board.x, 1.28, board.z);
      rail.castShadow = true;
      scene.add(rail);
      const panelCount = board.width > 90 ? 6 : 4;
      const panelGap = 0.48;
      const panelWidth = (board.width - 0.8 - panelGap * (panelCount - 1)) / panelCount;
      for (let panelIndex = 0; panelIndex < panelCount; panelIndex += 1) {
        const offset = -board.width / 2 + 0.4 + panelWidth / 2 + panelIndex * (panelWidth + panelGap);
        const messageIndex = (clubAdSeed + boardIndex * 3 + panelIndex) % advertising.length;
        const message = advertising[messageIndex];
        const texture = buildPitchAdvertisementTexture(club, message.title, message.detail, clubAdSeed + boardIndex + panelIndex, digitalBoards);
        const display = new THREE.Mesh(
          new THREE.PlaneGeometry(panelWidth, 1.72),
          new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide, toneMapped: false }),
        );
        display.position.set(
          board.rotation === 0 || board.rotation === Math.PI ? board.faceX + offset : board.faceX,
          1.28,
          board.rotation === 0 || board.rotation === Math.PI ? board.faceZ : board.faceZ + offset,
        );
        display.rotation.y = board.rotation;
        display.renderOrder = 3;
        scene.add(display);
      }
      const supportCount = Math.max(3, Math.floor(board.width / 24));
      for (let support = 0; support < supportCount; support += 1) {
        const offset = -board.width * 0.43 + support * (board.width * 0.86 / Math.max(1, supportCount - 1));
        addBox(board.rotation === 0 || board.rotation === Math.PI ? 0.34 : 0.72, 0.72, board.rotation === 0 || board.rotation === Math.PI ? 0.72 : 0.34,
          board.rotation === 0 || board.rotation === Math.PI ? offset : board.x,
          0.4,
          board.rotation === 0 || board.rotation === Math.PI ? board.z : offset,
          "#303a3b", scene, 0.7);
      }
    }

    if (draft.floodlights > 0) {
      for (const [x, z] of [[-72, -57], [72, -57], [-72, 57], [72, 57]]) {
        addBox(0.65, 28, 0.65, x, 13.5, z, "#717e72");
        addBox(4.6, 0.8, 1.2, x, 27.5, z, "#d7dcc2", scene, 0.42);
        for (let led = 0; led < Math.min(6, draft.floodlights + 2); led += 1) addBox(0.38, 0.22, 0.18, x - 1.8 + led * 0.72, 27.5, z + 0.61, "#fff3ca", scene, 0.18);
        const flood = new THREE.SpotLight("#e8f0d4", draft.floodlights * 5.5, 155, 0.72, 0.46, 1.2);
        flood.position.set(x, 27, z);
        flood.target.position.set(0, 0, 0);
        scene.add(flood, flood.target);
      }
    }

    const campusChildrenStart = scene.children.length;
    const createBuilding = (name: string, x: number, z: number, width: number, depth: number, floors: number, color: string, _photoCell: [number, number], style = "modern glass") => {
      const group = new THREE.Group();
      const floorHeight = 3.2;
      const glassFront = /glass|atrium|interchange|market hall|performance|learning/i.test(style);
      const brickFront = /brick|heritage|clubhouse|archive|lodge/i.test(style);
      const openFront = /garden|courtyard|street food|covered terrace|plaza/i.test(style);
      const wallColor = glassFront ? "#607e78" : brickFront ? "#75543f" : color;
      const trimColor = brickFront ? "#d0ae79" : glassFront ? "#84928c" : "#69776f";
      for (let floor = 0; floor < floors; floor += 1) {
        const floorY = floorHeight / 2 + floor * floorHeight;
        const facadeWidth = openFront && floor === 0 ? width * 0.72 : width;
        addBox(facadeWidth, floorHeight, depth, x, floorY, z, floor % 2 ? "#394b45" : wallColor, group, brickFront ? 0.88 : 0.5);
        addBox(width + 0.18, 0.24, 0.28, x, floor * floorHeight + 0.28, z - depth / 2 - 0.13, trimColor, group, 0.42);
        const windowCount = Math.max(3, Math.floor(width / 3.6));
        const windowWidth = Math.min(2.7, width / (windowCount + 1) * 0.7);
        for (let window = 0; window < windowCount; window += 1) {
          const windowX = x - width / 2 + (window + 1) * (width / (windowCount + 1));
          const glassColor = glassFront ? "#b1d0ca" : brickFront ? "#d6d8b8" : "#b0c2a9";
          addBox(windowWidth, glassFront ? 2.12 : 1.62, 0.2, windowX, floorY + 0.18, z - depth / 2 - 0.18, glassColor, group, glassFront ? 0.22 : 0.32);
          addBox(0.12, 2.35, 0.24, windowX, floorY + 0.18, z - depth / 2 - 0.2, trimColor, group, 0.5);
        }
        for (const side of [-1, 1]) {
          addBox(0.2, 1.45, Math.min(2.5, depth / 5), x + side * (width / 2 + 0.12), floorY + 0.1, z, glassFront ? "#9ebcb5" : "#aeb8a4", group, 0.4);
        }
      }
      if (brickFront) {
        const roofShape = new THREE.Shape();
        roofShape.moveTo(-width / 2 - 0.7, 0); roofShape.lineTo(0, Math.max(2.2, width * 0.11)); roofShape.lineTo(width / 2 + 0.7, 0); roofShape.lineTo(width / 2 + 0.7, -0.45); roofShape.lineTo(-width / 2 - 0.7, -0.45); roofShape.closePath();
        const roofMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(roofShape, { depth: depth + 1.4, bevelEnabled: false }), material(style.includes("Heritage") || style.includes("brick") ? "#55493b" : trimColor, 0.84, 0.08));
        roofMesh.position.set(x, floors * floorHeight + 0.85, z - depth / 2 - 0.7); roofMesh.castShadow = true; group.add(roofMesh);
      } else {
        addBox(width + 1.4, 0.82, depth + 1.4, x, floors * floorHeight + 0.4, z, trimColor, group, 0.46);
        if (glassFront || /performance|learning/i.test(style)) {
          for (const beamX of [-1, 1]) {
            const canopySupport = addBox(0.24, 1.8, 0.24, x + beamX * width * 0.34, floors * floorHeight + 1.15, z - depth / 2 - 1.4, "#c8d6c8", group, 0.42);
            canopySupport.rotation.z = beamX * -0.08;
          }
          addBox(width * 0.86, 0.24, 3.1, x, floors * floorHeight + 2, z - depth / 2 - 1.1, glassFront ? "#7ea39a" : "#788078", group, 0.38);
        }
      }
      if (openFront) {
        for (const side of [-1, 1]) addBox(0.48, 3, 0.48, x + side * width * 0.38, 1.7, z - depth / 2 - 0.7, "#d1c2a1", group, 0.52);
        addBox(width + 2, 0.3, 4.2, x, 3.4, z - depth / 2 - 1.6, trimColor, group, 0.38);
      }
      addBox(Math.min(6, width * 0.24), 2.2, 0.34, x, 1.3, z - depth / 2 - 0.28, "#18241e", group, 0.32);
      addBox(width * 0.52, 0.48, 2.2, x, 3.15, z - depth / 2 - 1.1, glassFront ? "#a5c8c0" : trimColor, group, 0.35);
      const nameBoard = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.84, Math.min(2, width * 0.1)), new THREE.MeshBasicMaterial({ map: labelTexture(name, club.colors[0]), side: THREE.DoubleSide }));
      nameBoard.position.set(x, floors * floorHeight + 1.05, z - depth / 2 - 0.55);
      group.add(nameBoard);
      for (let column = -1; column <= 1; column += 1) {
        const planterX = x + column * Math.min(5.2, width * 0.2);
        addBox(Math.min(3.6, width * 0.16), 0.72, 1.05, planterX, 0.42, z - depth / 2 - 2.7, "#48513a", group, 0.88);
        const shrub = new THREE.Mesh(new THREE.IcosahedronGeometry(0.72, 1), material("#648254"));
        shrub.position.set(planterX, 1.05, z - depth / 2 - 2.7);
        shrub.castShadow = true;
        group.add(shrub);
      }
      scene.add(group);
    };
    const createParkingGarage = (name: string, x: number, z: number, width: number, depth: number, floors: number) => {
      const group = new THREE.Group();
      const levelHeight = 3.5;
      const posts = Math.max(3, Math.floor(width / 10));
      for (let floor = 0; floor < floors; floor += 1) {
        const deckY = 0.4 + floor * levelHeight;
        addBox(width, 0.5, depth, x, deckY, z, floor % 2 ? "#9b9f91" : "#858d80", group, 0.82);
        for (let post = 0; post <= posts; post += 1) {
          const postX = x - width / 2 + post * (width / posts);
          for (const side of [-1, 1]) addBox(0.55, levelHeight, 0.55, postX, deckY + levelHeight / 2, z + side * (depth / 2 - 0.6), "#d1cec0", group, 0.55);
        }
        for (let rail = 0; rail < posts; rail += 1) {
          const railX = x - width / 2 + (rail + 0.5) * (width / posts);
          addBox(width / posts - 0.35, 0.55, 0.2, railX, deckY + 0.56, z - depth / 2 + 0.4, "#c6c7b6", group, 0.48);
          addBox(width / posts - 0.35, 0.55, 0.2, railX, deckY + 0.56, z + depth / 2 - 0.4, "#c6c7b6", group, 0.48);
        }
      }
      const rampFrom = new THREE.Vector3(x - width * 0.32, 0.55, z + depth * 0.25);
      const rampTo = new THREE.Vector3(x + width * 0.32, 0.55 + (floors - 1) * levelHeight, z + depth * 0.25);
      beam(rampFrom, rampTo, 0.7, "#b8b9aa", group);
      addBox(width * 0.62, 1.3, 0.5, x, floors * levelHeight + 0.2, z - depth / 2 - 0.32, club.colors[0], group, 0.38);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.57, 1.05), new THREE.MeshBasicMaterial({ map: labelTexture(name, club.colors[0]), side: THREE.DoubleSide }));
      sign.position.set(x, floors * levelHeight + 0.2, z - depth / 2 - 0.62);
      group.add(sign);
      scene.add(group);
    };
    const facilityPosition = (key: StadiumFacilityKey, width = 24, depth = 18) => {
      const layout = draft.facilityPlan[key];
      return layout.position ?? defaultFacilityPosition(key, layout.location, width, depth, siteInnerX, siteInnerZ);
    };
    const accessPlan = mode !== "match" ? getCampusAccessPlan(draft) : null;
    const facilitySizeScale = (key: StadiumFacilityKey) => facilitySizeFactor(draft.facilityPlan[key].size);
    const facilityFloors = (key: StadiumFacilityKey, base: number, level: number) => Math.max(1, Math.min(7, base + Math.floor(level / 2) + (draft.facilityPlan[key].size === "Flagship" ? 1 : 0)));
    const amenityScale = THREE.MathUtils.clamp(contextScale, 0.78, 1);
    const gravelMaterial = new THREE.MeshStandardMaterial({ map: buildParkingTexture("gravel"), roughness: 1 });
    const asphaltMaterial = new THREE.MeshStandardMaterial({ map: buildParkingTexture("asphalt"), roughness: 0.98 });
    const addVehicle = (x: number, z: number, color: string, scale = 1) => {
      addBox(1.72 * scale, 0.62 * scale, 3.55 * scale, x, 0.38 * scale, z, color, scene, 0.5);
      addBox(1.28 * scale, 0.42 * scale, 1.8 * scale, x, 0.86 * scale, z - 0.05 * scale, "#384844", scene, 0.3);
      addBox(1.08 * scale, 0.08 * scale, 0.62 * scale, x, 1.05 * scale, z - 0.19 * scale, "#8ca8a0", scene, 0.2);
      addBox(1.08 * scale, 0.08 * scale, 0.62 * scale, x, 1.05 * scale, z + 0.53 * scale, "#91aaa0", scene, 0.2);
    };
    const createParkingLot = (x: number, z: number, width: number, depth: number, surface: "gravel" | "asphalt", carCount: number) => {
      const lot = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), surface === "gravel" ? gravelMaterial : asphaltMaterial);
      lot.rotation.x = -Math.PI / 2;
      lot.position.set(x, 0.025, z);
      lot.receiveShadow = true;
      scene.add(lot);
      addBox(width + 1.2, 0.18, 0.85, x, 0.02, z - depth / 2, surface === "gravel" ? "#b2a78d" : "#a0a39a", scene, 0.92);
      if (surface === "asphalt") {
        const bays = Math.max(4, Math.floor(width / 3.15));
        for (let bay = 0; bay <= bays; bay += 1) {
          const bayX = x - width / 2 + bay * (width / bays);
          for (const row of [-1, 1]) addBox(0.11, 0.025, Math.min(4.7, depth * 0.36), bayX, 0.055, z + row * depth * 0.25, "#d8d9cb", scene, 0.74);
        }
        addBox(1.3, 0.03, 0.2, x, 0.06, z, "#d8d9cb", scene, 0.72);
        addBox(0.2, 0.03, 1.3, x, 0.06, z, "#d8d9cb", scene, 0.72);
      } else {
        for (let curb = -1; curb <= 1; curb += 1) addBox(0.38, 0.12, depth - 2, x - width * 0.38 + curb * width * 0.38, 0.12, z, "#9b917b", scene, 0.92);
      }
      const columns = Math.max(3, Math.floor(width / 4));
      const parked = Math.min(carCount, columns * 2);
      const vehicleColors = ["#87928c", club.colors[0], "#bead78", "#e3e3d6", "#5c6a76", "#8d4d42"];
      for (let car = 0; car < parked; car += 1) {
        const column = car % columns;
        const row = Math.floor(car / columns);
        const carX = x - width * 0.42 + (column + 0.5) * (width * 0.84 / columns);
        const carZ = z + (row === 0 ? -1 : 1) * Math.min(4.7, depth * 0.25);
        addVehicle(carX, carZ, vehicleColors[car % vehicleColors.length], surface === "gravel" ? 0.9 : 1);
      }
      for (const lampX of [x - width / 2 + 2, x + width / 2 - 2]) {
        addBox(0.24, 5.4, 0.24, lampX, 2.7, z + depth / 2 - 1.3, "#78847b", scene, 0.48);
        addBox(1.05, 0.16, 0.54, lampX, 5.45, z + depth / 2 - 1.3, "#e8edcf", scene, 0.26);
      }
    };
    const buildingSpecs: { key: StadiumFacilityKey; level: number; name: string; width: number; depth: number; floors: number; color: string; photo: [number, number] }[] = [
      { key: "superstore", level: draft.superstoreLevel, name: "CLUB SUPERSTORE", width: 20, depth: 14, floors: 2, color: "#9c7652", photo: [0, 0] },
      { key: "restaurant", level: draft.restaurantLevel, name: "MATCHDAY DINING", width: 21, depth: 15, floors: 2, color: "#98754c", photo: [2, 0] },
      { key: "hotel", level: draft.hotelLevel, name: "THE CLUB HOTEL", width: 25, depth: 16, floors: 4, color: "#839a9c", photo: [0, 1] },
      { key: "fanZone", level: draft.fanZoneLevel, name: "SUPPORTERS’ FAN ZONE", width: 23, depth: 15, floors: 1, color: "#879268", photo: [2, 1] },
      { key: "museum", level: draft.museumLevel, name: "CLUB MUSEUM", width: 21, depth: 13, floors: 2, color: "#99714e", photo: [1, 1] },
      { key: "transportHub", level: draft.transportHubLevel, name: "RAIL · COACH · WALK", width: 23, depth: 14, floors: 1, color: "#8d9b88", photo: [1, 0] },
      { key: "trainingGround", level: draft.trainingCentreLevel, name: "PERFORMANCE CENTRE", width: 30, depth: 20, floors: 2, color: "#637f72", photo: [0, 0] },
      { key: "trainingPitches", level: draft.trainingPitchesLevel, name: "TRAINING PITCHES", width: 68, depth: 47, floors: 0, color: "#4f7d4c", photo: [2, 1] },
      { key: "medicalCentre", level: draft.medicalCentreLevel, name: "SPORTS MEDICINE", width: 25, depth: 18, floors: 2, color: "#829c9b", photo: [0, 1] },
      { key: "academy", level: draft.academyCampusLevel, name: "ACADEMY CAMPUS", width: 26, depth: 18, floors: 2, color: "#a17b52", photo: [1, 1] },
      { key: "youthStadium", level: draft.youthStadiumLevel, name: "YOUTH STADIUM", width: 58, depth: 44, floors: 0, color: "#506b56", photo: [2, 1] },
    ];
    const createTrainingPitches = (x: number, z: number, width: number, depth: number, style: string, level: number) => {
      const base = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), material("#b1aa91", 0.98, 0));
      base.rotation.x = -Math.PI / 2; base.position.set(x, -0.02, z); base.receiveShadow = true; scene.add(base);
      const count = width > 95 ? 3 : width > 65 || level > 1 ? 2 : 1;
      const gap = Math.min(4, width * 0.035);
      const fieldWidth = (width * 0.9 - gap * (count - 1)) / count;
      const fieldDepth = depth * 0.82;
      const surface = /all-weather/i.test(style) ? "#286545" : /hybrid/i.test(style) ? "#38734d" : "#4d8550";
      for (let field = 0; field < count; field += 1) {
        const fieldX = x - ((count - 1) * (fieldWidth + gap)) / 2 + field * (fieldWidth + gap);
        const pitchMesh = new THREE.Mesh(new THREE.PlaneGeometry(fieldWidth, fieldDepth), material(surface, 0.94, /all-weather/i.test(style) ? 0.025 : 0));
        pitchMesh.rotation.x = -Math.PI / 2; pitchMesh.position.set(fieldX, 0.055, z); pitchMesh.receiveShadow = true; scene.add(pitchMesh);
        const stripes = 8;
        for (let strip = 0; strip < stripes; strip += 1) if (strip % 2 === 0) addBox(fieldWidth / stripes, 0.018, fieldDepth - 0.3, fieldX - fieldWidth / 2 + (strip + 0.5) * fieldWidth / stripes, 0.072, z, "#74a96c", scene, 0.98);
        const line = (lineWidth: number, lineDepth: number, lx: number, lz: number) => addBox(lineWidth, 0.026, lineDepth, lx, 0.09, lz, "#e8edcf", scene, 0.66);
        line(fieldWidth - 1, 0.16, fieldX, z - fieldDepth / 2); line(fieldWidth - 1, 0.16, fieldX, z + fieldDepth / 2);
        line(0.16, fieldDepth, fieldX - fieldWidth / 2, z); line(0.16, fieldDepth, fieldX + fieldWidth / 2, z);
        line(fieldWidth - 1, 0.12, fieldX, z);
        const circle = new THREE.Mesh(new THREE.TorusGeometry(Math.min(fieldDepth * 0.095, fieldWidth * 0.11), 0.07, 5, 36), material("#e8edcf"));
        circle.rotation.x = Math.PI / 2; circle.position.set(fieldX, 0.095, z); scene.add(circle);
        const goalWidth = Math.min(7.32, fieldWidth * 0.13);
        for (const end of [-1, 1]) {
          const goalZ = z + end * (fieldDepth / 2 - 0.16);
          const backZ = goalZ + end * 1.85;
          const halfGoalWidth = goalWidth / 2;
          const postTop = 1.92;
          const goalPost = "#f3f1df";
          for (const side of [-1, 1]) {
            beam(new THREE.Vector3(fieldX + side * halfGoalWidth, 0.12, goalZ), new THREE.Vector3(fieldX + side * halfGoalWidth, postTop, goalZ), 0.065, goalPost);
            beam(new THREE.Vector3(fieldX + side * halfGoalWidth, 0.12, backZ), new THREE.Vector3(fieldX + side * halfGoalWidth, postTop - 0.12, backZ), 0.05, goalPost);
            beam(new THREE.Vector3(fieldX + side * halfGoalWidth, postTop, goalZ), new THREE.Vector3(fieldX + side * halfGoalWidth, postTop - 0.12, backZ), 0.045, goalPost);
            beam(new THREE.Vector3(fieldX + side * halfGoalWidth, 0.12, goalZ), new THREE.Vector3(fieldX + side * halfGoalWidth, 0.12, backZ), 0.04, goalPost);
          }
          beam(new THREE.Vector3(fieldX - halfGoalWidth, postTop, goalZ), new THREE.Vector3(fieldX + halfGoalWidth, postTop, goalZ), 0.065, goalPost);
          beam(new THREE.Vector3(fieldX - halfGoalWidth, postTop - 0.12, backZ), new THREE.Vector3(fieldX + halfGoalWidth, postTop - 0.12, backZ), 0.045, goalPost);
          const netSegments: number[] = [];
          const addNetCord = (a: [number, number, number], b: [number, number, number]) => netSegments.push(...a, ...b);
          const netRows = 5;
          const netColumns = 8;
          for (let row = 0; row <= netRows; row += 1) {
            const fraction = row / netRows;
            const frontY = 0.14 + fraction * (postTop - 0.14);
            const backY = 0.14 + fraction * (postTop - 0.26 - 0.14);
            addNetCord([fieldX - halfGoalWidth, backY, backZ], [fieldX + halfGoalWidth, backY, backZ]);
            for (const side of [-1, 1] as const) addNetCord([fieldX + side * halfGoalWidth, frontY, goalZ], [fieldX + side * halfGoalWidth, backY, backZ]);
          }
          for (let column = 0; column <= netColumns; column += 1) {
            const fraction = column / netColumns;
            const netX = fieldX - halfGoalWidth + fraction * goalWidth;
            addNetCord([netX, 0.14, backZ], [netX, postTop - 0.26, backZ]);
            addNetCord([netX, postTop, goalZ], [netX, postTop - 0.12, backZ]);
          }
          const netGeometry = new THREE.BufferGeometry();
          netGeometry.setAttribute("position", new THREE.Float32BufferAttribute(netSegments, 3));
          const net = new THREE.LineSegments(netGeometry, new THREE.LineBasicMaterial({ color: "#eff0e4", transparent: true, opacity: 0.52, depthWrite: false }));
          net.renderOrder = 3;
          scene.add(net);
        }
        for (const side of [-1, 1]) for (let post = 0; post <= 8; post += 1) addBox(0.16, 2.1, 0.16, fieldX + side * (fieldWidth / 2 + 0.8), 1.05, z - fieldDepth / 2 + post * fieldDepth / 8, "#71857a", scene, 0.65);
      }
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(width * 0.42, 27), 2.8), new THREE.MeshBasicMaterial({ map: labelTexture("TRAINING CAMPUS", club.colors[0]), side: THREE.DoubleSide }));
      sign.position.set(x, 2.4, z - depth / 2 - 1.8); scene.add(sign);
    };
    const createYouthStadium = (x: number, z: number, width: number, depth: number, style: string, level: number) => {
      const pitchWidth = width * 0.68;
      const pitchDepth = depth * 0.68;
      const pitchMesh = new THREE.Mesh(new THREE.PlaneGeometry(pitchWidth, pitchDepth), material("#4d8050", 0.94, 0));
      pitchMesh.rotation.x = -Math.PI / 2; pitchMesh.position.set(x, 0.1, z); pitchMesh.receiveShadow = true; scene.add(pitchMesh);
      for (let strip = 0; strip < 8; strip += 1) if (strip % 2 === 0) addBox(pitchWidth / 8, 0.02, pitchDepth - 0.3, x - pitchWidth / 2 + (strip + 0.5) * pitchWidth / 8, 0.12, z, "#73a669", scene, 0.96);
      const boundary = (w: number, d: number, bx: number, bz: number) => addBox(w, 0.035, d, bx, 0.145, bz, "#e8edcf", scene, 0.6);
      boundary(pitchWidth, 0.14, x, z - pitchDepth / 2); boundary(pitchWidth, 0.14, x, z + pitchDepth / 2); boundary(0.14, pitchDepth, x - pitchWidth / 2, z); boundary(0.14, pitchDepth, x + pitchWidth / 2, z); boundary(pitchWidth, 0.1, x, z);
      for (const side of [-1, 1]) {
        const endStand = side < 0 && /community bowl/i.test(style);
        const standWidth = endStand ? pitchWidth * 0.48 : width * 0.82;
        const standDepth = Math.max(4, depth * 0.14);
        const standZ = z + side * (depth / 2 - standDepth / 2);
        const standColor = side < 0 ? club.colors[0] : "#6d7770";
        const rows = Math.min(7, 3 + level);
        for (let row = 0; row < rows; row += 1) {
          const rowWidth = standWidth - row * 1.1;
          addBox(rowWidth, 0.75, 1.15, x, 0.75 + row * 0.8, standZ + side * row * 0.32, row % 2 ? "#68736c" : standColor, scene, 0.77);
          for (let seat = 0; seat < Math.floor(rowWidth / 1.7); seat += 1) addBox(0.56, 0.25, 0.62, x - rowWidth / 2 + 0.9 + seat * ((rowWidth - 1.8) / Math.max(1, Math.floor(rowWidth / 1.7) - 1)), 1.2 + row * 0.8, standZ + side * row * 0.32, club.colors[0], scene, 0.55);
        }
        if (!/open/i.test(style)) addBox(standWidth + 3, 0.7, standDepth + 5, x, 4.9 + rows * 0.8, standZ - side * 0.2, /covered|arena/i.test(style) ? club.colors[0] : "#d9d8cb", scene, 0.44);
        for (let post = -1; post <= 1; post += 2) addBox(0.4, 5.2, 0.4, x + post * (standWidth / 2 + 1), 2.6, standZ, "#6d7b70", scene, 0.65);
      }
      addBox(width + 3, 0.14, depth + 3, x, 0, z, "#968f7a", scene, 0.94);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.52, 2.1), new THREE.MeshBasicMaterial({ map: labelTexture("ACADEMY MATCHDAY", club.colors[0]), side: THREE.DoubleSide }));
      sign.position.set(x, 1.9, z - depth / 2 - 1.9); scene.add(sign);
    };
    const createTransportHub = (x: number, z: number, width: number, depth: number, style: string, level: number) => {
      const group = new THREE.Group();
      addBox(width, 0.18, depth, x, 0.03, z, "#737d78", group, 0.94);
      const rail = /rail/i.test(style);
      const platformZ = z - depth * 0.23;
      const platformDepth = depth * 0.27;
      addBox(width * 0.9, 0.65, platformDepth, x, 0.4, platformZ, "#b7b6a6", group, 0.9);
      addBox(width * 0.87, 0.035, 0.28, x, 0.746, platformZ + platformDepth / 2 - 0.25, "#d1b465", group, 0.8);
      const posts = level >= 2 ? 5 : 3;
      for (let i = 0; i < posts; i++) {
        const px = x - width * 0.39 + i * width * 0.78 / (posts - 1);
        addBox(0.22, 3.2, 0.22, px, 2.25, platformZ, "#62756d", group, 0.55);
      }
      addBox(width * 0.94, 0.25, platformDepth + 1.2, x, 3.9, platformZ, "#6e827b", group, 0.38);
      if (rail) {
        const trackZ = z + depth * 0.19;
        const trackDepth = depth * 0.31;
        addBox(width * 0.93, 0.12, trackDepth, x, 0.15, trackZ, "#66645c", group, 0.98);
        for (let i = 0; i < 16; i++) {
          const px = x - width * 0.43 + i * width * 0.86 / 15;
          addBox(0.22, 0.12, trackDepth * 0.85, px, 0.25, trackZ, "#514739", group, 0.95);
        }
        for (const side of [-1, 1]) addBox(width * 0.92, 0.13, 0.1, x, 0.37, trackZ + side * trackDepth * 0.28, "#a3aaa1", group, 0.3);
      } else {
        const bays = level >= 2 ? 4 : 3;
        for (let i = 0; i <= bays; i++) {
          const px = x - width * 0.43 + i * width * 0.86 / bays;
          addBox(0.12, 0.025, depth * 0.45, px, 0.14, z + depth * 0.19, "#d8d6b9", group, 0.9);
        }
        const busX = x - width * 0.24;
        addBox(width * 0.16, 1.7, depth * 0.31, busX, 1.25, z + depth * 0.19, "#d4d5c7", group, 0.45);
        addBox(width * 0.165, 0.65, depth * 0.27, busX, 1.7, z + depth * 0.19, "#425d5b", group, 0.25);
      }
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.46, 0.9), new THREE.MeshBasicMaterial({ map: labelTexture(rail ? "RAIL STATION" : "COACH & TRANSIT", club.colors[0]), side: THREE.DoubleSide }));
      sign.position.set(x, 3.3, platformZ + platformDepth / 2 + 0.1);
      group.add(sign);
      scene.add(group);
    };
    const occupiedFacilitySites: FacilitySiteFootprint[] = [];
    const footprintFor = (key: StadiumFacilityKey): Omit<FacilitySiteFootprint, "x" | "z" | "key"> => {
      const spec = buildingSpecs.find(item => item.key === key);
      const level = key === "carPark" ? draft.carParkLevel : spec?.level ?? 1;
      return getFacilityFootprint(key, Math.max(1, level), draft.facilityPlan[key].size, draft.capacity);
    };
    for (const asset of buildingSpecs) {
      if (asset.level <= 0) continue;
      const { width, depth } = getFacilityFootprint(asset.key, asset.level, draft.facilityPlan[asset.key].size, draft.capacity);
      const { x, z } = accessPlan?.sites.find(site => site.key === asset.key) ?? facilityPosition(asset.key, width, depth);
      occupiedFacilitySites.push({ key: asset.key, x, z, width, depth });
      const route = accessPlan?.sites.find(site => site.key === asset.key)?.path;
      if (route) for (let i = 1; i < route.length; i++) {
        const a = route[i - 1], b = route[i];
        const length = Math.hypot(b.x - a.x, b.z - a.z);
        if (length < 0.1) continue;
        const walkway = addBox(length + 0.2, 0.12, roadLevel >= 1 ? 5 : 3.6, (a.x + b.x) / 2, -0.035, (a.z + b.z) / 2, "#bab7a6", scene, 0.96);
        walkway.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
        walkway.receiveShadow = true;
      }
      if (asset.key === "transportHub") createTransportHub(x, z, width, depth, draft.facilityPlan[asset.key].style, asset.level);
      else if (asset.key === "trainingPitches") createTrainingPitches(x, z, width, depth, draft.facilityPlan[asset.key].style, asset.level);
      else if (asset.key === "youthStadium") createYouthStadium(x, z, width, depth, draft.facilityPlan[asset.key].style, asset.level);
      else {
        createBuilding(asset.name, x, z, width, depth, facilityFloors(asset.key, asset.floors, asset.level), asset.color, asset.photo, draft.facilityPlan[asset.key].style);
        if (asset.key === "medicalCentre") {
          const front = z - depth / 2 - 0.8;
          addBox(3.6, 3.6, 0.35, x + width * 0.31, 3.1, front, "#e4e9df", scene, 0.55);
          addBox(0.8, 2.7, 0.4, x + width * 0.31, 3.1, front - 0.2, "#b84b43", scene, 0.52);
          addBox(2.7, 0.8, 0.4, x + width * 0.31, 3.1, front - 0.21, "#b84b43", scene, 0.52);
          addBox(width * 0.5, 0.15, 4, x, 0.04, front - 2, "#a4aaa0", scene, 0.9);
        }
      }
    }
    if (draft.carParkLevel > 0) {
      const layout = draft.facilityPlan.carPark;
      const scale = amenityScale * facilitySizeScale("carPark");
      const officialParking = draft.capacity >= 18_000;
      const { width, depth } = getFacilityFootprint("carPark", draft.carParkLevel, draft.facilityPlan.carPark.size, draft.capacity);
      const { x, z } = accessPlan?.sites.find(site => site.key === "carPark") ?? facilityPosition("carPark", width, depth);
      occupiedFacilitySites.push({ key: "carPark", x, z, width, depth });
      const route = accessPlan?.sites.find(site => site.key === "carPark")?.path;
      if (route) for (let i = 1; i < route.length; i++) {
        const a = route[i - 1], b = route[i];
        const length = Math.hypot(b.x - a.x, b.z - a.z);
        if (length < 0.1) continue;
        const walkway = addBox(length + 0.2, 0.12, 3.6, (a.x + b.x) / 2, -0.035, (a.z + b.z) / 2, "#bab7a6", scene, 0.96);
        walkway.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
        walkway.receiveShadow = true;
      }
      const cars = Math.round((officialParking ? 18 : 8) * scale + draft.carParkLevel * 2);
      if (layout.style === "Open parking deck") {
        createParkingGarage(officialParking ? "OFFICIAL PARKING" : "VISITOR PARKING", x, z, width, depth, Math.max(1, Math.min(5, draft.carParkLevel + (layout.size === "Flagship" ? 1 : 0))));
      } else {
        const surface = layout.style === "Gravel terrace" ? "gravel" : "asphalt";
        createParkingLot(x, z, width, depth, surface, cars);
        if (layout.style === "Solar canopy") {
          for (let row = -1; row <= 1; row += 2) {
            const canopyZ = z + row * depth * 0.27;
            addBox(width * 0.88, 0.22, 6.2 * scale, x, 4.4 * scale, canopyZ, "#344b4b", scene, 0.28);
            for (const side of [-1, 1]) addBox(0.25, 4.3 * scale, 0.25, x + side * width * 0.42, 2.15 * scale, canopyZ, "#98a89c", scene, 0.58);
          }
        }
        addBox(Math.min(12, width * 0.32), 1.7, 0.5, x, 1, z - depth / 2 - 0.4, club.colors[0], scene, 0.34);
        const parkingSign = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(10, width * 0.27), 1.3), new THREE.MeshBasicMaterial({ map: labelTexture(officialParking ? "OFFICIAL PARKING" : "GRAVEL PARKING", club.colors[0]), side: THREE.DoubleSide }));
        parkingSign.position.set(x, 1, z - depth / 2 - 0.7);
        scene.add(parkingSign);
      }
    } else if (compactGround) {
      createParkingLot(-siteInnerX - 42, siteInnerZ * 0.48, 26 * amenityScale, 21 * amenityScale, "gravel", 6);
    } else if (draft.capacity >= 18_000) {
      createParkingLot(-siteInnerX - 51, siteInnerZ * 0.5, 33 * amenityScale, 25 * amenityScale, "asphalt", 8);
    }

    const districtTrees = createStadiumDistrictTrees(clubColorSeed);
    const addTree = districtTrees.add;
    const contextTrees: { x: number; z: number; scale: number }[] = [];
    const siteSetting: StadiumSiteSetting = draft.siteSetting ?? "Suburban campus";
    const urbanSetting = ["Dense terraces", "Railway quarter", "Industrial fringe", "Market streets"].includes(siteSetting);
    for (let tree = 0; tree < (urbanSetting ? 10 : 24); tree += 1) {
      const angle = tree / 24 * Math.PI * 2;
      const x = Math.cos(angle) * (siteInnerX + 57);
      const z = Math.sin(angle) * (siteInnerZ + 43);
      if (Math.abs(x) > siteInnerX + 39 && Math.abs(z) > 24 && Math.abs(z) < siteInnerZ + 36) continue;
      contextTrees.push({ x, z, scale: (0.78 + (tree % 3) * 0.08) * amenityScale });
    }
    if (["Garden bowl", "Hilltop terraces", "Lakeside canopy"].includes(draft.architecture ?? "")) {
      for (let tree = 0; tree < 18; tree += 1) {
        const x = -siteInnerX * 0.82 + (tree % 9) * (siteInnerX * 0.205);
        const z = tree < 9 ? -(siteInnerZ + 30) : siteInnerZ + 30;
        contextTrees.push({ x, z, scale: (0.84 + (tree % 3) * 0.1) * amenityScale });
      }
    }
    if (["Riverside glass", "Lakeside canopy"].includes(draft.architecture ?? "")) {
      if (draft.architecture === "Lakeside canopy") {
        const water = new THREE.Mesh(new THREE.PlaneGeometry(40, 14), new THREE.MeshPhysicalMaterial({ color: "#315e61", metalness: 0.35, roughness: 0.2, transparent: true, opacity: 0.8 }));
        water.rotation.x = -Math.PI / 2;
        water.position.set(92, 0.05, -74);
        scene.add(water);
      }
    }
    if (draft.architecture === "Market hall") {
      for (const z of [-72, 72]) {
        for (let stall = 0; stall < 6; stall += 1) {
          const x = -42 + stall * 17;
          addBox(9, 4, 8, x, 2, z, stall % 2 ? "#765d42" : "#65503b");
          const awning = addBox(10, 0.8, 9.2, x, 4.3, z, stall % 2 ? club.colors[0] : "#c7a66b");
          awning.rotation.z = -0.03;
        }
      }
    }

    // Keep the completed bowl and its pitch together at the selected plot position.
    if (draft.groundLayout?.pitch) {
      const { x, z } = draft.groundLayout.pitch;
      for (const object of scene.children.slice(groundObjectsStart)) {
        object.position.x += x;
        object.position.z += z;
      }
    }
    addStadiumContext(scene, club, siteSetting, siteInnerX, siteInnerZ, addTree, contextTrees, acquiredLand);
    districtTrees.flush(scene);
    for (const side of acquiredLand) {
      const { width, depth, centerX, centerZ } = getStadiumLandParcel(siteInnerX, siteInnerZ, side);
      const urbanParcel = ["Dense terraces", "Railway quarter", "Industrial fringe", "Market streets"].includes(siteSetting);
      addBox(width - 2, 0.9, depth - 2, centerX, -0.43, centerZ, urbanParcel ? "#7b7766" : "#687c62", scene, 0.96);
      addPlane(width - 8, depth - 8, centerX, 0.025, centerZ, urbanParcel ? "#7b7766" : "#687c62");
      addBox(width - 4, 0.38, 1.2, centerX, 0.05, centerZ - depth / 2 + 1.5, "#9e9d8d", scene, 0.96);
      addBox(width - 4, 0.38, 1.2, centerX, 0.05, centerZ + depth / 2 - 1.5, "#9e9d8d", scene, 0.96);
      addBox(1.2, 0.38, depth - 4, centerX - width / 2 + 1.5, 0.05, centerZ, "#9e9d8d", scene, 0.96);
      addBox(1.2, 0.38, depth - 4, centerX + width / 2 - 1.5, 0.05, centerZ, "#9e9d8d", scene, 0.96);
      const postMaterial = material("#59645e", 0.6, 0.42);
      const railMaterial = material("#77827a", 0.52, 0.5);
      const postCount = 7;
      for (let index = 0; index <= postCount; index += 1) {
        const t = -0.5 + index / postCount;
        if (side === "north" || side === "south") {
          for (const edge of [-1, 1]) {
            const fenceZ = centerZ + edge * (depth / 2 - 2.2);
            if (edge === (side === "north" ? 1 : -1) && Math.abs(t) < 0.12) continue;
            const postX = centerX + t * (width - 6);
            addBox(0.34, 2.1, 0.34, postX, 1.05, fenceZ, postMaterial, scene, 0.54);
          }
          for (const edge of [-1, 1]) {
            const fenceX = centerX + edge * (width / 2 - 2.2);
            addBox(0.3, 1.7, 0.3, fenceX, 0.85, centerZ + t * (depth - 6), postMaterial, scene, 0.55);
          }
        } else {
          for (const edge of [-1, 1]) {
            const fenceX = centerX + edge * (width / 2 - 2.2);
            if (edge === (side === "east" ? -1 : 1) && Math.abs(t) < 0.12) continue;
            const postZ = centerZ + t * (depth - 6);
            addBox(0.34, 2.1, 0.34, fenceX, 1.05, postZ, postMaterial, scene, 0.54);
          }
          for (const edge of [-1, 1]) {
            const fenceZ = centerZ + edge * (depth / 2 - 2.2);
            addBox(0.3, 1.7, 0.3, centerX + t * (width - 6), 0.85, fenceZ, postMaterial, scene, 0.55);
          }
        }
      }
      const railSections = 14;
      for (const edge of [-1, 1]) {
        for (let segment = 0; segment < railSections; segment += 1) {
          const t = -0.5 + (segment + 0.5) / railSections;
          const horizontalGate = (side === "north" && edge === 1) || (side === "south" && edge === -1);
          if (!(horizontalGate && Math.abs(t) < 0.08)) {
            const horizontalSpan = (width - 6) / railSections - 0.6;
            const fenceZ = centerZ + edge * (depth / 2 - 2.2);
            const fenceX = centerX + t * (width - 6);
            addBox(horizontalSpan, 0.16, 0.16, fenceX, 0.82, fenceZ, railMaterial, scene, 0.52);
            addBox(horizontalSpan, 0.14, 0.14, fenceX, 1.52, fenceZ, railMaterial, scene, 0.52);
          }
          const verticalGate = (side === "east" && edge === -1) || (side === "west" && edge === 1);
          if (!(verticalGate && Math.abs(t) < 0.08)) {
            const verticalSpan = (depth - 6) / railSections - 0.6;
            const fenceX = centerX + edge * (width / 2 - 2.2);
            const fenceZ = centerZ + t * (depth - 6);
            addBox(0.16, 0.16, verticalSpan, fenceX, 0.82, fenceZ, railMaterial, scene, 0.52);
            addBox(0.14, 0.14, verticalSpan, fenceX, 1.52, fenceZ, railMaterial, scene, 0.52);
          }
        }
      }
      // Route new access along the outer road network. A direct centreline
      // from the plot to the old ground can cut straight through existing
      // houses, shops or a station, even though the parcel itself is vacant.
      for (const road of getStadiumLandAccessRoads(siteInnerX, siteInnerZ, side)) {
        addBox(road.width, 0.18, road.depth, road.x, -0.055, road.z, "#484d49", scene, 0.96);
        const horizontal = road.width >= road.depth;
        const length = horizontal ? road.width : road.depth;
        if (length < 24) continue;
        const dashCount = Math.max(3, Math.floor(length / 24));
        for (let dash = 0; dash < dashCount; dash += 1) {
          const offset = -length / 2 + 7 + dash * (length - 14) / Math.max(1, dashCount - 1);
          addBox(horizontal ? 4.5 : 0.18, 0.025, horizontal ? 0.18 : 4.5, road.x + (horizontal ? offset : 0), 0.05, road.z + (horizontal ? 0 : offset), "#d4cfbc", scene, 0.9);
        }
      }
      const horizontal = side === "north" || side === "south";
      addBox(horizontal ? 8 : width - 12, 0.14, horizontal ? depth - 12 : 8, centerX, 0.065, centerZ, "#555b55", scene, 0.95);
      const signX = side === "east" ? centerX - width / 2 - 0.6 : side === "west" ? centerX + width / 2 + 0.6 : centerX;
      const signZ = side === "north" ? centerZ + depth / 2 + 0.6 : side === "south" ? centerZ - depth / 2 - 0.6 : centerZ;
      const signRotation = side === "north" ? 0 : side === "south" ? Math.PI : side === "east" ? -Math.PI / 2 : Math.PI / 2;
      addLabel(`CLUB LAND · ${side.toUpperCase()}`, signX, 2.8, signZ, 26, 2.8, club.colors[0], signRotation);
      for (const [xOffset, zOffset] of [[-width * 0.28, -depth * 0.23], [width * 0.28, -depth * 0.23], [-width * 0.28, depth * 0.23], [width * 0.28, depth * 0.23]] as const) {
        addBox(0.55, 0.8, 0.55, centerX + xOffset, 0.45, centerZ + zOffset, "#d7bf7b", scene, 0.48);
      }
    }

    if (draft.project) {
      addBox(0.65, 30, 0.65, 100, 15, -48, "#b9aa74");
      addBox(33, 0.45, 0.45, 84, 29.6, -48, "#b9aa74");
      beam(new THREE.Vector3(83, 29, -48), new THREE.Vector3(72, 4, -47), 0.19, "#d4c18b");
      beam(new THREE.Vector3(115, 29, -48), new THREE.Vector3(119, 18, -48), 0.19, "#d4c18b");
      addBox(0.35, 9, 0.35, 119, 14, -48, "#d4c18b");
    }

    // The match broadcast shares the same stand, seat, roof, pitch and lighting
    // objects as the Facilities architect. Only the wider campus is kept out of
    // the broadcast frame so plots, parking and background trees cannot read as
    // floating scenery above the far stand.
    const campusGroup = new THREE.Group();
    campusGroup.name = "stadium-campus-context";
    campusGroup.visible = mode === "facilities";
    campusGroup.add(...scene.children.splice(campusChildrenStart));
    scene.add(campusGroup);

    // Matchday technical areas use the same ground coordinates as the pitch.
    // The dugouts, staff and officials are deliberately kept outside the
    // facilities campus group so the match camera always shows them.
    type MatchOfficialActor = { group: THREE.Group; kind: "referee" | "assistant"; lane: -1 | 1; startX: number };
    const matchOfficials: MatchOfficialActor[] = [];
    if (mode === "match") {
      const humanGeometry = {
        torso: new THREE.CylinderGeometry(0.2, 0.27, 0.72, 7),
        head: new THREE.SphereGeometry(0.17, 10, 8),
        hair: new THREE.SphereGeometry(0.175, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.58),
        arm: new THREE.CylinderGeometry(0.055, 0.07, 0.58, 6),
        leg: new THREE.CylinderGeometry(0.075, 0.085, 0.6, 6),
        seatedLeg: new THREE.CylinderGeometry(0.075, 0.08, 0.55, 6),
        foot: new THREE.BoxGeometry(0.16, 0.11, 0.3),
      };
      const skinMaterial = material("#ba927b", 0.82, 0);
      const hairMaterial = material("#302d2a", 0.88, 0);
      const trouserMaterial = material("#202b2b", 0.88, 0);
      const shoeMaterial = material("#121918", 0.72, 0.02);
      const createTechnicalFigure = (shirtColor: string, x: number, z: number, posture: "standing" | "seated", tag?: string, flag = false) => {
        const figure = new THREE.Group();
        figure.position.set(x, 0.22, z);
        figure.rotation.y = z < 0 ? 0 : Math.PI;
        const shirt = material(shirtColor, 0.72, 0.01);
        const torso = new THREE.Mesh(humanGeometry.torso, shirt);
        torso.position.y = posture === "seated" ? 1.02 : 1.05;
        figure.add(torso);
        const head = new THREE.Mesh(humanGeometry.head, skinMaterial);
        head.position.y = 1.56;
        figure.add(head);
        const hair = new THREE.Mesh(humanGeometry.hair, hairMaterial);
        hair.position.y = 1.62;
        figure.add(hair);
        for (const side of [-1, 1] as const) {
          const arm = new THREE.Mesh(humanGeometry.arm, shirt);
          arm.position.set(side * 0.25, 1.05, 0.01);
          arm.rotation.z = side * -0.22;
          figure.add(arm);
          if (posture === "seated") {
            const thigh = new THREE.Mesh(humanGeometry.seatedLeg, trouserMaterial);
            thigh.position.set(side * 0.12, 0.62, 0.24);
            thigh.rotation.x = Math.PI / 2;
            figure.add(thigh);
            const shin = new THREE.Mesh(humanGeometry.leg, trouserMaterial);
            shin.position.set(side * 0.12, 0.3, 0.5);
            figure.add(shin);
            const foot = new THREE.Mesh(humanGeometry.foot, shoeMaterial);
            foot.position.set(side * 0.12, 0.12, 0.57);
            figure.add(foot);
          } else {
            const leg = new THREE.Mesh(humanGeometry.leg, trouserMaterial);
            leg.position.set(side * 0.12, 0.36, 0);
            figure.add(leg);
            const foot = new THREE.Mesh(humanGeometry.foot, shoeMaterial);
            foot.position.set(side * 0.12, 0.08, 0.02);
            figure.add(foot);
          }
        }
        if (flag) {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.9, 5), material("#333934", 0.55, 0.16));
          pole.position.set(0.39, 1.35, 0.05);
          pole.rotation.z = -0.14;
          figure.add(pole);
          const flagMesh = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.055), material("#e79442", 0.55, 0.02));
          flagMesh.position.set(0.47, 1.69, 0.05);
          figure.add(flagMesh);
          addBox(0.42, 0.12, 0.06, 0.47, 1.69, 0.09, "#f2e3b7", figure, 0.7);
        }
        if (tag) {
          const tagSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: playerNameTexture(tag), transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
          tagSprite.position.set(0, 2.35, 0);
          tagSprite.scale.set(tag.length > 4 ? 5.8 : 3.8, 0.82, 1);
          tagSprite.renderOrder = 7;
          figure.add(tagSprite);
        }
        scene.add(figure);
        return figure;
      };

      const awayColor = matchPlayers.find((marker) => marker.team === "away")?.color ?? "#c94b47";
      const technicalTeams = [
        { key: "home", label: "HOME", color: club.colors[0], x: -22 },
        { key: "away", label: "AWAY", color: awayColor, x: 22 },
      ] as const;
      for (const team of technicalTeams) {
        const centerX = team.x;
        const frontZ = 36.6;
        const rearZ = 40.1;
        addBox(18, 0.18, 3.8, centerX, 2.78, (frontZ + rearZ) / 2, team.color, scene, 0.46);
        addBox(17.5, 0.1, 3.45, centerX, 2.86, (frontZ + rearZ) / 2, glass, scene, 0.42);
        addBox(17.4, 1.72, 0.075, centerX, 1.58, frontZ, glass, scene, 0.34);
        addBox(17.4, 1.72, 0.075, centerX, 1.58, rearZ, glass, scene, 0.34);
        for (const edge of [-1, 1] as const) {
          addBox(0.12, 2.65, 0.12, centerX + edge * 8.65, 1.47, frontZ, "#aebcb4", scene, 0.42);
          addBox(0.12, 2.65, 0.12, centerX + edge * 8.65, 1.47, rearZ, "#aebcb4", scene, 0.42);
        }
        addBox(17.2, 0.5, 0.68, centerX, 0.78, 38.15, "#37413b", scene, 0.7);
        for (let seat = 0; seat < 6; seat += 1) {
          const x = centerX - 6.8 + seat * 2.72;
          addBox(1.35, 0.12, 0.66, x, 1.12, 38.05, team.color, scene, 0.45);
          addBox(1.35, 0.66, 0.12, x, 1.42, 38.32, "#66716b", scene, 0.75);
          createTechnicalFigure(seat === 0 ? "#333c38" : team.color, x, 38.62, "seated");
        }
        addBox(20, 0.045, 0.13, centerX, 0.255, 35.65, "#d9ddca", scene, 0.75);
        createTechnicalFigure("#e0bd63", centerX + (team.key === "home" ? 10.3 : -10.3), 35.9, "standing", "MGR");
        addLabel(`${team.label} · COACH + SUBS`, centerX, 3.72, 40.18, 14, 1.35, "#17251f", 0);
      }

      // Keep the referee clear of the centre spot at kick-off. Starting on the
      // ball's path makes the first frames read as if the official is dribbling.
      const referee = createTechnicalFigure("#252d2d", -14, -4, "standing", "REF");
      const nearAssistant = createTechnicalFigure("#e6c94c", -34, 35.1, "standing", "AR 1", true);
      const farAssistant = createTechnicalFigure("#e6c94c", 34, -35.1, "standing", "AR 2", true);
      matchOfficials.push({ group: referee, kind: "referee", lane: 1, startX: 0 });
      matchOfficials.push({ group: nearAssistant, kind: "assistant", lane: 1, startX: -34 });
      matchOfficials.push({ group: farAssistant, kind: "assistant", lane: -1, startX: 34 });
    }

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableRotate = mode !== "match";
    controls.enableZoom = mode !== "match";
    if (mode === "facilities" && preset === "Stand view") controls.target.set(0, 3, -12);
    else if (mode === "facilities" && cameraPositionRef.current && cameraTargetRef.current) controls.target.set(...cameraTargetRef.current);
    else controls.target.set(0, mode === "match" ? matchCameraTargetY : preset === "Pitch" ? 1.5 : 8, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.055;
    controls.enablePan = mode !== "match";
    controls.minDistance = mode === "match" ? matchCameraMinDistance : preset === "Stand view" ? 12 : preset === "Pitch" ? 18 : 60;
    controls.maxDistance = mode === "match" ? matchCameraMaxDistance : 2200;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.minPolarAngle = Math.PI * 0.12;
    controls.screenSpacePanning = true;
    controls.update();
    const referenceDistance = camera.position.distanceTo(controls.target);
    const updateZoom = () => setZoomPercent(Math.round(referenceDistance / Math.max(1, camera.position.distanceTo(controls.target)) * 100));
    controls.addEventListener("end", updateZoom);
    controlsRef.current = controls;
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerStart: [number, number] | null = null;
    const onPointerMove = (event: PointerEvent) => {
      if (mode === "match") return;
      if (placementFacilityRef.current) {
        renderer.domElement.style.cursor = "crosshair";
        return;
      }
      const bounds = renderer.domElement.getBoundingClientRect();
      pointer.set(((event.clientX - bounds.left) / bounds.width) * 2 - 1, -((event.clientY - bounds.top) / bounds.height) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      renderer.domElement.style.cursor = raycaster.intersectObjects(standPickSurfaces, false).length ? "pointer" : "grab";
    };
    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      pointerStart = [event.clientX, event.clientY];
    };
    const onPointerUp = (event: PointerEvent) => {
      if (!pointerStart) return;
      const distance = Math.hypot(event.clientX - pointerStart[0], event.clientY - pointerStart[1]);
      pointerStart = null;
      if (distance > 7) return;
      if (mode === "match") return;
      const bounds = renderer.domElement.getBoundingClientRect();
      pointer.set(((event.clientX - bounds.left) / bounds.width) * 2 - 1, -((event.clientY - bounds.top) / bounds.height) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      const placing = placementFacilityRef.current;
      if (placing) {
        const ground = raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3());
        if (ground) {
          const footprint = footprintFor(placing);
          const xLimit = Math.max(0, campusWidth / 2 - footprint.width / 2 - 8);
          const zLimit = Math.max(0, campusDepth / 2 - footprint.depth / 2 - 8);
          let x = THREE.MathUtils.clamp(ground.x, -xLimit, xLimit);
          let z = THREE.MathUtils.clamp(ground.z, -zLimit, zLimit);
          if (Math.abs(x) < siteInnerX && Math.abs(z) < siteInnerZ) {
            const toX = siteInnerX - Math.abs(x);
            const toZ = siteInnerZ - Math.abs(z);
            if (toX < toZ) x = Math.sign(x || 1) * Math.min(xLimit, siteInnerX + 34);
            else z = Math.sign(z || 1) * Math.min(zLimit, siteInnerZ + 30);
          }
          if (!campusPlotIsOwned(x, z, footprint.width, footprint.depth, siteInnerX, siteInnerZ, draft.acquiredLand ?? [])) {
            setPlacementNotice("That plot is outside club land. Acquire the neighboring parcel under Upgrade → Land & plots first.");
            return;
          }
          if (facilitySiteHasCollision({ key: placing, x, z, ...footprint }, occupiedFacilitySites)) {
            setPlacementNotice("That plot overlaps another facility. Click a clear space around the stadium.");
            return;
          }
          setPlacementNotice("");
          placeFacilityRef.current(placing, { x: Math.round(x), z: Math.round(z) });
        }
        return;
      }
      const hit = raycaster.intersectObjects(standPickTargets, true)[0];
      let target: THREE.Object3D | null = hit?.object ?? null;
      while (target && !target.userData.standSide) target = target.parent;
      if (target?.userData.standSide) {
        const cornerSides = target.userData.cornerSides as [StandSide, StandSide] | undefined;
        if (cornerSides && hit) {
          const [centerX, centerZ] = target.userData.cornerCenter as [number, number];
          const start = target.userData.cornerStart as number;
          const end = target.userData.cornerEnd as number;
          let angle = Math.atan2(centerZ - hit.point.z, hit.point.x - centerX);
          while (angle < start) angle += Math.PI * 2;
          const share = THREE.MathUtils.clamp((angle - start) / (end - start), 0, 1);
          selectStandRef.current(cornerSides[share <= 0.5 ? 0 : 1]);
        } else selectStandRef.current(target.userData.standSide as StandSide);
      }
    };
    renderer.domElement.style.cursor = placementFacility ? "crosshair" : "grab";
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointerup", onPointerUp);
    const syncRendererSize = () => {
      const width = Math.max(host.clientWidth, 1);
      const height = Math.max(host.clientHeight, 1);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      if (mode === "match") {
        // The match modal can mount before its grid has measured. Reframe after
        // the first real ResizeObserver size so the pitch never stays tiny.
        const frame = matchFrameForAspect(width / height);
        matchCameraTargetY = frame.targetY;
        matchCameraMinDistance = frame.minDistance;
        matchCameraMaxDistance = frame.maxDistance;
        camera.position.set(...frame.position);
        camera.lookAt(0, frame.targetY, 0);
        const controls = controlsRef.current;
        if (controls) {
          controls.target.set(0, frame.targetY, 0);
          controls.minDistance = frame.minDistance;
          controls.maxDistance = frame.maxDistance;
          controls.update();
        }
      }
      // Keep the canvas's CSS box in sync as well as its drawing buffer. In
      // match mode the stage can resize from a one-pixel initial layout; using
      // updateStyle=false leaves the visible canvas stuck at that old height.
      renderer.setSize(width, height);
      invalidateScene();
    };
    const resize = new ResizeObserver(syncRendererSize);
    resize.observe(host);
    syncRendererSize();
    let animation = 0;
    const onContextLost = (event: Event) => {
      event.preventDefault();
      sceneDisposed = true;
      window.cancelAnimationFrame(animation);
      animation = 0;
      setWebglUnavailable(true);
      setSceneReady(false);
      onSceneReadyRef.current?.(false);
    };
    renderer.domElement.addEventListener("webglcontextlost", onContextLost);
    let previousAnimationTime = performance.now();
    let nextRefereeTrackAt = 0;
    let refereeTrackPoint = { x: -18, z: -8 };
    const projectedPoint = new THREE.Vector3();
    const matchMarkerReferenceDistance = camera.position.distanceTo(new THREE.Vector3(0, 0.9, 0));
    const projectToStage = (x: number, y: number, z: number, width: number, height: number) => {
      projectedPoint.set(x, y, z).project(camera);
      return {
        left: (projectedPoint.x * 0.5 + 0.5) * width,
        top: (-projectedPoint.y * 0.5 + 0.5) * height,
        depth: projectedPoint.z,
      };
    };
    const renderFrame = () => {
      animation = 0;
      if (document.hidden || sceneDisposed) return;
      const roofMoving = advanceRoof();
      if (mode === "match") animation = window.requestAnimationFrame(renderFrame);
      let namedPlayerIds = new Set<string>();
      refreshMatchTagElements();
      if (renderer.domElement.clientWidth !== host.clientWidth || renderer.domElement.clientHeight !== host.clientHeight) {
        syncRendererSize();
      }
      if (matchBall) {
        const now = performance.now();
        const frameDelta = Math.min(0.1, Math.max(0, (now - previousAnimationTime) / 1000));
        previousAnimationTime = now;
        const actions = matchActionsRef.current;
        const sequenceStart = sequenceStartedAtRef.current || now;
        if (sequenceStart !== simulationSequenceStart) {
          simulationSequenceStart = sequenceStart;
          simulationElapsed = 0;
          simulationRemainder = 0;
          simulationActionSignature = getLiveActionSignature(actions);
          playbackClockRef.current = { actionSignature: simulationActionSignature, elapsed: 0, remainder: 0 };
          const firstAction = actions[0];
          const startsWithRestart = firstAction?.isPenalty === true || firstAction?.type === "kickoff" || firstAction?.type === "corner" || firstAction?.type === "throw-in" || firstAction?.type === "free-kick";
          liveSimulation = createLiveSimulationState(simulationPlayers, firstAction ? { x: firstAction.x, y: firstAction.y } : undefined, latestMatchSimulationRef.current ?? liveSimulation, startsWithRestart);
          latestMatchSimulationRef.current = liveSimulation;
          previousLiveSimulation = liveSimulation;
        }
        simulationRemainder += getLiveSimulationFrameDelta(frameDelta, matchSpeedRef.current, matchPlayingRef.current);
        while (simulationRemainder >= LIVE_SIMULATION_STEP_SECONDS) {
          simulationRemainder -= LIVE_SIMULATION_STEP_SECONDS;
          simulationElapsed += LIVE_SIMULATION_STEP_SECONDS;
          const stepProgress = Math.min(1, simulationElapsed / LIVE_MATCH_ACTION_SECONDS);
          const { action: stepAction, progress: stepActionProgress } = getLivePlaybackAction(actions, stepProgress);
          const stepSettle = THREE.MathUtils.smoothstep(simulationElapsed, LIVE_MATCH_ACTION_SECONDS, LIVE_MATCH_SEQUENCE_SECONDS);
          previousLiveSimulation = liveSimulation;
          liveSimulation = stepLiveSimulation(liveSimulation, simulationPlayers, stepAction, stepActionProgress, LIVE_SIMULATION_STEP_SECONDS, stepSettle);
          latestMatchSimulationRef.current = liveSimulation;
          playbackClockRef.current = { actionSignature: simulationActionSignature, elapsed: simulationElapsed, remainder: simulationRemainder };
        }
        const sequenceProgress = Math.min(1, simulationElapsed / LIVE_MATCH_ACTION_SECONDS);
        const { action, progress: actionProgress } = getLivePlaybackAction(actions, sequenceProgress);
        namedPlayerIds = new Set([action?.playerId, action?.targetPlayerId, action?.reboundPlayerId].filter((id): id is string => Boolean(id)));
        const crowdReaction = getBroadcastCrowdReaction(action?.type, action?.shotOutcome, actionProgress);
        crowdBankTargets.forEach((target) => {
          const awaySection = target.side === "north" && target.tier === 0;
          const crowdClubId = awaySection ? awayTeamId : club.id;
          const responseScale = action ? action.clubId === crowdClubId ? 1 : 0.58 : 0;
          target.mesh.material.emissiveIntensity = 0.12 + crowdReaction * responseScale;
        });
        const settle = THREE.MathUtils.smoothstep(simulationElapsed + simulationRemainder, LIVE_MATCH_ACTION_SECONDS, LIVE_MATCH_SEQUENCE_SECONDS);
        const simulationView = interpolateLiveSimulation(previousLiveSimulation, liveSimulation, simulationRemainder / LIVE_SIMULATION_STEP_SECONDS);
        const ballTarget = new THREE.Vector3(simulationView.ball.x, simulationView.ball.y, simulationView.ball.z);
        if (matchBallElement) {
          const width = Math.max(host.clientWidth, 1);
          const height = Math.max(host.clientHeight, 1);
          camera.updateMatrixWorld();
          const point = projectToStage(simulationView.ball.x, simulationView.ball.y, simulationView.ball.z, width, height);
          matchBallElement.style.left = `${point.left}px`;
          matchBallElement.style.top = `${point.top}px`;
          matchBallElement.style.opacity = point.depth >= -1 && point.depth <= 1 ? "1" : "0";
        }
        if (action) {
          // Show a contact beat so the animated body pose and ball release agree.
          const carrierId = action.type === "shot" && action.shotOutcome === "rebound"
            ? actionProgress >= 0.9 ? action.reboundPlayerId : action.playerId
            : action.type === "pass" || action.type === "corner" || action.type === "throw-in" || action.type === "free-kick"
            ? actionProgress >= 0.92 ? action.targetPlayerId : action.playerId
            : action.playerId;
          movingPlayers.forEach((player) => {
            const isCarrier = player.id === carrierId;
            player.ring.material.color.set(isCarrier ? "#f4d052" : "#f0f2ec");
            player.ring.material.emissive.set(isCarrier ? "#a67308" : "#000000");
            player.ring.scale.setScalar(isCarrier ? 1.2 : 1);
            const destination = simulationView.players[player.id];
            if (!destination) return;
            const previousX = player.group.position.x;
            const previousZ = player.group.position.z;
            const speed = Math.hypot(destination.vx, destination.vz);
            // Keep the body rooted to the turf while the legs animate. A
            // vertical hop on every movement made the players appear to float.
            player.group.position.set(THREE.MathUtils.clamp(destination.x, -51.5, 51.5), 0.21, THREE.MathUtils.clamp(destination.z, -32.5, 32.5));
            const faceBall = Boolean(action && (player.clubId !== action.clubId || player.id === carrierId));
            const facing = getBroadcastFacingAngle(
              { x: previousX, z: previousZ },
              { x: destination.vx, z: destination.vz },
              { x: ballTarget.x, z: ballTarget.z },
              faceBall,
            );
            if (facing !== null) player.group.rotation.y = facing;
            const isTaker = player.id === action.playerId && actionProgress < 0.92;
            const pose = getBroadcastPlayerPose({
              elapsed: simulationElapsed,
              phase: player.phase,
              speed,
              isCarrier: player.id === carrierId,
              isTaker,
              isReceiver: player.id === action.targetPlayerId && (action.type === "pass" || action.type === "kickoff"),
              actionType: action.type,
              actionProgress,
            });
            const kickingLeg = player.phase % 2 < 1 ? 0 : 1;
            player.arms.forEach((arm, armIndex) => {
              arm.rotation.x = armIndex === 0 ? pose.leftArmSwing : pose.rightArmSwing;
              arm.rotation.z = pose.throwInReach * Math.PI * (armIndex === 0 ? 0.94 : 1.06);
              player.elbows[armIndex].rotation.x = -0.12 - pose.throwInReach * 0.18;
            });
            player.legs.forEach((leg, legIndex) => {
              leg.rotation.x = (legIndex === 0 ? pose.leftLegSwing : pose.rightLegSwing)
                + (legIndex === kickingLeg ? pose.kickFollowThrough : -pose.kickFollowThrough * 0.12);
              player.knees[legIndex].rotation.x = (legIndex === 0 ? pose.leftKneeFlex : pose.rightKneeFlex)
                + (legIndex === kickingLeg ? pose.kickFollowThrough * 0.22 : 0);
              player.feet[legIndex].rotation.x = (legIndex === kickingLeg ? -pose.kickFollowThrough * 0.42 : 0)
                - (legIndex === 0 ? pose.leftKneeFlex : pose.rightKneeFlex) * 0.28;
            });
            player.torso.rotation.x = pose.torsoLean;
            player.torso.rotation.z = pose.lateralLean;
          });
        } else {
          movingPlayers.forEach((player) => {
            const destination = simulationView.players[player.id];
            if (!destination) return;
            const speed = Math.hypot(destination.vx, destination.vz);
            player.group.position.set(THREE.MathUtils.clamp(destination.x, -51.5, 51.5), 0.21, THREE.MathUtils.clamp(destination.z, -32.5, 32.5));
            const pose = getBroadcastPlayerPose({ elapsed: simulationElapsed, phase: player.phase, speed });
            player.arms.forEach((arm, index) => {
              arm.rotation.x = index === 0 ? pose.leftArmSwing : pose.rightArmSwing;
              arm.rotation.z = 0;
              player.elbows[index].rotation.x = -0.12;
            });
            player.legs.forEach((leg, index) => {
              leg.rotation.x = index === 0 ? pose.leftLegSwing : pose.rightLegSwing;
              leg.rotation.y = 0;
              player.knees[index].rotation.x = index === 0 ? pose.leftKneeFlex : pose.rightKneeFlex;
              player.feet[index].rotation.x = -(index === 0 ? pose.leftKneeFlex : pose.rightKneeFlex) * 0.28;
            });
            player.torso.rotation.x = pose.torsoLean;
            player.torso.rotation.z = pose.lateralLean;
          });
        }
        const breakMode = matchPlayingRef.current ? null : matchBreakRef.current;
        if (breakMode) {
          const walkOffProgress = THREE.MathUtils.clamp((performance.now() - breakStartedAtRef.current) / 2600, 0, 1);
          const easedWalkOff = THREE.MathUtils.smoothstep(walkOffProgress, 0, 1);
          movingPlayers.forEach((player, playerIndex) => {
            const existing = player.group.userData.breakWalk as { mode: string; x: number; z: number } | undefined;
            if (!existing || existing.mode !== breakMode) player.group.userData.breakWalk = { mode: breakMode, x: player.group.position.x, z: player.group.position.z };
            const origin = player.group.userData.breakWalk as { mode: string; x: number; z: number };
            const ownDugoutX = player.clubId === club.id ? -22 : 22;
            const teammates = movingPlayers.filter((candidate) => candidate.clubId === player.clubId);
            const teamLane = teammates.findIndex((candidate) => candidate.id === player.id) - (teammates.length - 1) * 0.5;
            const exitX = ownDugoutX + teamLane * 0.66 + Math.sin(playerIndex * 1.7) * 0.35;
            const exitZ = 38.7;
            player.group.position.set(THREE.MathUtils.lerp(origin.x, exitX, easedWalkOff), 0.21, THREE.MathUtils.lerp(origin.z, exitZ, easedWalkOff));
            player.group.rotation.y = Math.atan2(exitX - origin.x, exitZ - origin.z);
            player.group.scale.setScalar(0.84 * (1 - THREE.MathUtils.clamp((walkOffProgress - 0.82) / 0.18, 0, 1)));
            player.group.visible = walkOffProgress < 1;
            const walk = Math.sin(performance.now() / 190 + player.phase) * 0.32 * (1 - walkOffProgress);
            player.legs.forEach((leg, index) => { leg.rotation.x = index === 0 ? walk : -walk; });
          });
          if (matchBall) matchBall.visible = walkOffProgress < 0.55;
        } else {
          movingPlayers.forEach((player) => {
            const existing = player.group.userData.breakWalk as { mode: string; x: number; z: number } | undefined;
            if (!existing) return;
            let returnStart = player.group.userData.breakReturnStart as { x: number; z: number; at: number } | undefined;
            if (!returnStart) {
              returnStart = { x: player.group.position.x, z: player.group.position.z, at: performance.now() };
              player.group.userData.breakReturnStart = returnStart;
            }
            const returnProgress = THREE.MathUtils.clamp((performance.now() - returnStart.at) / 1300, 0, 1);
            const target = simulationView.players[player.id];
            if (!target) return;
            player.group.visible = true;
            const easedReturn = THREE.MathUtils.smoothstep(returnProgress, 0, 1);
            player.group.position.set(THREE.MathUtils.lerp(returnStart.x, target.x, easedReturn), 0.21, THREE.MathUtils.lerp(returnStart.z, target.z, easedReturn));
            player.group.scale.setScalar(0.84 * Math.min(1, returnProgress * 2.2));
            if (returnProgress >= 1) {
              delete player.group.userData.breakWalk;
              delete player.group.userData.breakReturnStart;
              player.group.scale.setScalar(0.84);
              player.group.position.set(THREE.MathUtils.clamp(target.x, -51.5, 51.5), 0.21, THREE.MathUtils.clamp(target.z, -32.5, 32.5));
            }
          });
          if (matchBall) matchBall.visible = true;
        }
        const previousBallPosition = matchBall.position.clone();
        matchBall.position.copy(ballTarget);
        matchOfficials.forEach((official) => {
          const targetPlayerId = action && actionProgress >= 0.92 ? action.targetPlayerId : action?.playerId;
          const playTeam = targetPlayerId ? movingPlayers.find((player) => player.id === targetPlayerId) : undefined;
          const movementX = ballTarget.x - previousBallPosition.x;
          const movementZ = ballTarget.z - previousBallPosition.z;
          const movementLength = Math.hypot(movementX, movementZ);
          const directionX = movementLength > 0.45 ? movementX / movementLength : (playTeam?.attacksRight === false ? -1 : 1);
          const directionZ = movementLength > 0.45 ? movementZ / movementLength : 0;
          const breakMode = matchPlayingRef.current ? null : matchBreakRef.current;
          if (official.kind === "referee" && !breakMode && action && now >= nextRefereeTrackAt) {
            const restart = action.isPenalty === true || action.type === "corner" || action.type === "throw-in" || action.type === "free-kick";
            refereeTrackPoint = getBroadcastRefereeTarget({
              ball: { x: ballTarget.x, z: ballTarget.z },
              movement: { x: movementX, z: movementZ },
              fallbackAttackDirection: playTeam?.attacksRight === false ? -1 : 1,
              current: refereeTrackPoint,
              restart,
            });
            nextRefereeTrackAt = now + 1_100;
          }
          const targetX = official.kind === "referee"
            ? breakMode ? 0 : refereeTrackPoint.x
            : !action ? official.startX : THREE.MathUtils.clamp(ballTarget.x + official.lane * 5, -49, 49);
          const targetZ = official.kind === "referee"
            ? breakMode ? 37.5 : refereeTrackPoint.z
            : official.lane * 35.1;
          const previousX = official.group.position.x;
          const previousZ = official.group.position.z;
          if (official.kind === "referee") {
            const nextPosition = stepBroadcastOfficial(
              { x: previousX, z: previousZ },
              { x: targetX, z: targetZ },
              frameDelta,
            );
            official.group.position.x = nextPosition.x;
            official.group.position.z = nextPosition.z;
          } else {
            official.group.position.x = THREE.MathUtils.lerp(previousX, targetX, 0.12);
            official.group.position.z = THREE.MathUtils.lerp(previousZ, targetZ, 0.12);
          }
          const travelDistance = Math.hypot(official.group.position.x - previousX, official.group.position.z - previousZ);
          official.group.position.y = 0.22 + (official.kind === "assistant" ? Math.min(0.04, travelDistance * 0.28) : 0);
          if (travelDistance > 0.003) official.group.rotation.y = Math.atan2(official.group.position.x - previousX, official.group.position.z - previousZ);
        });
      }
      controls.update();
      if (mode === "match" && matchTagElements.size) {
        const width = Math.max(host.clientWidth, 1);
        const height = Math.max(host.clientHeight, 1);
        camera.updateMatrixWorld();
        for (const player of movingPlayers) {
          const tag = matchTagElements.get(player.id);
          if (!tag) continue;
          // Keep the number/name badge on the lower shirt and close to the
          // grounded model. Chest-high anchors lifted the labels off the pitch
          // in the shallow laptop broadcast view.
          const marker = projectToStage(player.group.position.x, player.group.position.y + 0.92 * player.group.scale.y, player.group.position.z, width, height);
          const markerX = marker.left;
          const markerY = marker.top;
          const onScreen = marker.depth >= -1 && marker.depth <= 1
            && markerX >= 0 && markerX <= width
            && markerY >= 0 && markerY <= height;
          // Number markers stay attached to their player. The old collision
          // avoidance moved them several badge-widths away from the player,
          // which made the shape hard to read and could look like players were
          // floating off the pitch. Keep surnames for the active passer and
          // receiver; use clean shirt numbers for everyone else.
          tag.style.left = `${markerX}px`;
          tag.style.top = `${markerY}px`;
          // Keep the DOM marker at the same perspective scale as its 3D player.
          const playerDistance = camera.position.distanceTo(player.group.position);
          const markerScale = THREE.MathUtils.clamp(matchMarkerReferenceDistance / Math.max(playerDistance, 1), 0.68, 1.08);
          tag.style.setProperty("--match-marker-scale", markerScale.toFixed(3));
          tag.style.visibility = onScreen && player.group.visible ? "visible" : "hidden";
          tag.style.display = "grid";
          tag.dataset.labelCrowded = namedPlayerIds.has(player.id) ? "false" : "true";
          const teamColor = matchColors.get(player.id) ?? "#e8edf4";
          const teamRgb = teamColor.replace("#", "").match(/.{2}/g)?.map((part) => Number.parseInt(part, 16)) ?? [232, 237, 244];
          const teamLuma = teamRgb[0] * 0.2126 + teamRgb[1] * 0.7152 + teamRgb[2] * 0.0722;
          tag.style.setProperty("--match-team-color", teamColor);
          tag.style.setProperty("--match-number-ink", teamLuma > 154 ? "#11212a" : "#fff");
          tag.style.opacity = onScreen && player.group.visible ? "1" : "0";
          tag.dataset.onPitchScreen = onScreen && player.group.visible ? "true" : "false";
        }
      }
      try {
        renderer.render(scene, camera);
        if (roofMoving) invalidateScene();
        if (!renderedFrameRef.current) {
          renderedFrameRef.current = true;
          setSceneReady(true);
          onSceneReadyRef.current?.(true);
        }
      } catch {
        window.cancelAnimationFrame(animation);
        animation = 0;
        sceneDisposed = true;
        setWebglUnavailable(true);
        setSceneReady(false);
        onSceneReadyRef.current?.(false);
      }
    };
    invalidateScene = () => {
      if (!sceneDisposed && !document.hidden && !animation) animation = window.requestAnimationFrame(renderFrame);
    };
    const onVisibilityChange = () => {
      if (document.hidden) { window.cancelAnimationFrame(animation); animation = 0; }
      else { previousAnimationTime = performance.now(); invalidateScene(); }
    };
    invalidateSceneRef.current = invalidateScene;
    controls.addEventListener("change", invalidateScene);
    document.addEventListener("visibilitychange", onVisibilityChange);
    invalidateScene();

    return () => {
      sceneDisposed = true;
      stopCrestLoad?.();
      if (!crestSurface.parent) { crestSurface.geometry.dispose(); (crestSurface.material as THREE.Material).dispose(); }
      invalidateSceneRef.current = () => {};
      updateRoofRef.current = () => {};
      document.removeEventListener("visibilitychange", onVisibilityChange);
      controls.removeEventListener("change", invalidateScene);
      onSceneReadyRef.current?.(false);
      cameraTargetRef.current = cameraLayoutSignatureRef.current === sceneCameraSignature ? controls.target.toArray() as [number, number, number] : null;
      cameraPositionRef.current = cameraLayoutSignatureRef.current === sceneCameraSignature
        ? camera.position.toArray() as [number, number, number]
        : null;
      window.cancelAnimationFrame(animation);
      resize.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      controlsRef.current = null;
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.InstancedMesh) {
          object.geometry.dispose();
          const meshMaterials = Array.isArray(object.material) ? object.material : [object.material];
          meshMaterials.forEach((meshMaterial) => {
            if (meshMaterial.map) meshMaterial.map.dispose();
            meshMaterial.dispose();
          });
        }
        if (object instanceof THREE.Sprite) {
          object.material.map?.dispose();
          object.material.dispose();
        }
      });
      materials.clear();
      roofPanelTextures.forEach((texture) => texture.dispose());
      roofPanelTextures.clear();
      seatGeometry.dispose();
      skyTexture?.dispose();
      crowdBankTexture?.dispose();
      crowdBankTextures.forEach((texture) => texture.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [club, crowdFill, draft, matchPlayers, matchViewpoint, matchdayCrowd, mode, preset, retractableOwner, viewLayoutSignature]);

  useEffect(() => { updateRoofRef.current(); }, [roofPosition]);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!landFocus || !controls || mode !== "facilities") return;
    const { x, z } = getStadiumSiteDimensions(draft.capacity, draft.standTiers, draft.standDesigns);
    const plot = landFocus.side ? getStadiumLandParcel(x, z, landFocus.side) : null;
    const target = new THREE.Vector3(plot?.centerX ?? 0, 4, plot?.centerZ ?? 0);
    const offset = plot ? new THREE.Vector3(125, 155, 125) : new THREE.Vector3(148, 166, 148);
    controls.target.copy(target);
    controls.object.position.copy(target).add(offset);
    controls.update();
  }, [landFocus, mode, draft.capacity, draft.standTiers, draft.standDesigns]);

  useEffect(() => {
    for (const side of ["north", "east", "south", "west"] as const) {
      const indicator = selectionIndicatorsRef.current[side];
      if (indicator) indicator.visible = selectedStand === side;
    }
    invalidateSceneRef.current();
  }, [selectedStand]);

  useEffect(() => {
    const canvas = stageRef.current?.querySelector("canvas");
    if (canvas) canvas.style.cursor = placementFacility ? "crosshair" : "grab";
    setPlacementNotice("");
  }, [placementFacility]);

  const resetView = (next: ViewPreset) => {
    setPreset(next);
    setZoomPercent(100);
    const groundScale = Math.sqrt(THREE.MathUtils.clamp(draft.capacity / 24_600, 0.42, 1.8));
    const cameraScale = 0.72 + groundScale * 0.28;
    const campusExpansionScale = mode === "facilities" ? (draft.acquiredLand?.length ?? 0) ? 1.5 : 1 : 1;
    const presetZoom = mode === "facilities" && next === "Aerial" ? 1.08 : mode === "facilities" && next === "Broadcast" ? 0.85 : 1;
    const position = next === "Stand view" ? CAMERA[next] : (next === "Aerial" && mode === "facilities" ? facilitiesAerialCamera(draft) : next === "Pitch" && mode === "facilities" ? stadiumFacilitiesCamera(getMainStadiumStand(draft.standTiers, draft.tiers), "Pitch") : CAMERA[next]).map((coordinate) => coordinate * cameraScale * campusExpansionScale * presetZoom) as [number, number, number];
    cameraPositionRef.current = position;
    const controls = controlsRef.current;
    if (controls) {
      controls.minDistance = next === "Stand view" ? 12 : next === "Pitch" && mode === "facilities" ? 18 : 60;
      controls.object.position.set(...position);
      if (next === "Stand view") controls.target.set(0, 3, -12);
      else controls.target.set(0, mode === "match" ? 6 : next === "Pitch" ? 1.5 : 8, 0);
      controls.update();
    }
  };

  const changeZoom = (factor: number) => {
    const controls = controlsRef.current;
    if (!controls) return;
    const before = controls.object.position.distanceTo(controls.target);
    controls.object.position.sub(controls.target).multiplyScalar(factor).clampLength(controls.minDistance, controls.maxDistance).add(controls.target);
    const after = controls.object.position.distanceTo(controls.target);
    controls.update();
    setZoomPercent(value => Math.max(10, Math.min(1000, Math.round(value * before / Math.max(1, after)))));
  };

  useEffect(() => {
    if (zoomCommand && mode === "facilities" && controlsRef.current) {
      const controls = controlsRef.current;
      const before = controls.object.position.distanceTo(controls.target);
      controls.object.position.sub(controls.target).multiplyScalar(zoomCommand.direction === "in" ? 1 / 1.2 : 1.2)
        .clampLength(controls.minDistance, controls.maxDistance).add(controls.target);
      const after = controls.object.position.distanceTo(controls.target);
      controls.update();
      setZoomPercent(value => Math.max(10, Math.min(1000, Math.round(value * before / Math.max(1, after)))));
    }
  }, [zoomCommand, mode]);

  return <div className={`stadium-scene-shell ${externalFacilitiesFallback && !sceneReady ? "is-scene-loading" : ""} ${placementFacility ? "facility-placement-mode" : ""} ${mode === "match" ? "stadium-scene-match-mode" : ""}`}>
    {mode === "facilities" && <span className="stadium-crest-texture-source" ref={crestSourceRef} aria-hidden="true"><ClubCrestArt club={club} /></span>}
    <div className="stadium-scene-stage" ref={stageRef}>
      {mode === "match" && <>
        <div className="stadium-match-ground-label" style={{ "--stadium-home-color": club.colors[0], "--stadium-accent-color": club.colors[1] } as CSSProperties}><strong>{club.stadium.name}</strong><span>{club.name} · {club.stadium.capacity.toLocaleString("en-GB")} seats</span></div>
        <span className="stadium-match-ball" data-match-ball aria-hidden="true" />
        <div className="stadium-match-name-layer" aria-hidden="true">{matchPlayers.map((player) => {
        const words = player.name.trim().split(/\s+/);
        const surname = words.at(-1) ?? player.name;
        const label = surname.length > 9 ? `${surname.slice(0, 8)}…` : surname;
        return <span key={player.id} data-match-player-id={player.id} data-team={player.team} data-player-number={player.number} title={`${player.number}. ${player.name}`}><b>{player.number}</b><small>{label}</small></span>;
      })}</div></>}
    </div>
    {mode === "facilities" && (!sceneReady || webglUnavailable) && !externalFacilitiesFallback && <StadiumSceneFallback club={club} draft={draft} selectedStand={selectedStand} onSelectStand={onSelectStand} placementFacility={placementFacility} onPlaceFacility={onPlaceFacility} unavailable={webglUnavailable} />}
    {mode === "match" && webglUnavailable && <div className="stadium-match-art-fallback"><ClubGroundArtwork club={club} /><span>Illustrated ground view · Live 3D requires browser hardware acceleration</span></div>}
    {mode === "match" ? <>
      <div className="match-stadium-live-tag"><span /> LIVE MATCH · {matchMinute >= 90 ? "90′" : `${matchMinute}′`}</div>
    </> : <>
      {placementFacility && <div className="stadium-placement-prompt" role="status"><strong>PLACING {placementFacility.replace(/([A-Z])/g, " $1").toUpperCase()}</strong><span>{placementNotice || "Click an open area around the stadium to set its position"}</span></div>}
      <div className="stadium-scene-toolbar" role="group" aria-label="Stadium camera views">{(["Aerial", "Pitch"] as const).map((view) => <button type="button" key={view} aria-pressed={preset === view} className={preset === view ? "active" : ""} onClick={() => resetView(view)}>{view}</button>)}<button type="button" className={`stadium-crowd-preview-toggle ${matchdayCrowd ? "active" : ""}`} aria-pressed={matchdayCrowd} onClick={() => setMatchdayCrowd((value) => !value)}>{matchdayCrowd ? "Fans on" : "Fans off"}</button></div>
      {retractableOwner && <div className="stadium-roof-preview-control" role="group" aria-label="Retractable roof preview"><span>Roof preview</span>{(["Open", "Closed"] as const).map(position => <button type="button" key={position} aria-pressed={roofPosition === position} onClick={() => setRoofPosition(position)}>{position}</button>)}</div>}
      {sceneReady && !webglUnavailable && <div className="stadium-scene-tip"><span>DRAG TO SPIN 360°</span><i /><button type="button" aria-label="Zoom out" onClick={() => changeZoom(1.2)}>−</button><span aria-live="polite">{zoomPercent}%</span><button type="button" aria-label="Zoom in" onClick={() => changeZoom(1 / 1.2)}>+</button><button type="button" aria-label="Reset stadium view" onClick={() => resetView(preset)}>Reset</button></div>}
    </>}
  </div>;
}

