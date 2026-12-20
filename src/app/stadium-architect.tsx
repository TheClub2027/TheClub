"use client";

import { type CSSProperties, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Activity, BadgeCheck, Building2, Check, Clock3, Dumbbell, GraduationCap, Lightbulb, MapPinned, Search, Store, Trophy, Wrench } from "lucide-react";
import { estimateStadiumCommercialIncome, getClub, getClubFacilityUpgradeCost, normalizeCareer, startStadiumProject, upgradeClubFacility } from "@/lib/game";
import { CORNER_STAND_DESIGN_OPTIONS, STAND_DESIGN_OPTIONS, STAND_FACADES, STAND_FRONTAGES, STAND_STRUCTURES, defaultExecutiveBoxes, defaultStandDesigns, defaultStandFacades, defaultStandFrontages, defaultStandNames, defaultStandRoofs, defaultStandSeatColors, getStandBuildCost, getStandDesign, getStandTierChangeCost, standCapacityFactor } from "@/lib/stadium-designs";
import { FACILITY_DESIGNS, FACILITY_LOCATIONS, FACILITY_SIZES, defaultFacilityPlan, facilityBuildFactor, facilityLayoutChangeCost, facilitySizeFactor, normalizeFacilityPlan, siteParcelAcquisitionCost, STADIUM_LAND_SIDES } from "@/lib/stadium-facilities";
import type { FacilityLayout, FacilitySize, StadiumFacilityKey, StadiumFacilityPlan, StadiumLandSide } from "@/lib/stadium-facilities";
import type { Career, CornerSide, CornerStands, CornerStandDesigns, Roof, StandDesignId, StandDesigns, StandFacades, StandFrontages, StandNames, StandRoofs, StandSeatColors, ExecutiveBoxesBySide, StandSide, StandTiers, Stadium } from "@/lib/game";
import StadiumScenePreview from "./stadium-scene-preview";

const SIDES: { id: StandSide; label: string }[] = [
  { id: "north", label: "North stand" }, { id: "east", label: "East stand" },
  { id: "south", label: "South stand" }, { id: "west", label: "West stand" },
];
const ROOF_OPTIONS: Roof[] = ["Open sky", "Flat canopy", "Cantilever", "Continuous bowl", "Retractable roof", "Wave canopy", "Glazed shell", "Lattice roof"];
const ROOF_COST: Record<Roof, number> = { "Open sky": 0, "Flat canopy": 180_000, Cantilever: 310_000, "Continuous bowl": 560_000, "Retractable roof": 1_450_000, "Wave canopy": 485_000, "Glazed shell": 760_000, "Lattice roof": 390_000 };
const CORNERS: { id: CornerSide; label: string }[] = [
  { id: "northWest", label: "North-west" }, { id: "northEast", label: "North-east" },
  { id: "southWest", label: "South-west" }, { id: "southEast", label: "South-east" },
];
const UPGRADE_TOOLS = [
  { id: "stands", label: "Stands", icon: Building2, target: "upgrade-stands" },
  { id: "youth", label: "Youth team", icon: GraduationCap, target: "upgrade-youth" },
  { id: "transport", label: "Transport", icon: MapPinned, target: "upgrade-transport" },
  { id: "land", label: "Land & plots", icon: Building2, target: "upgrade-land" },
  { id: "commercial", label: "Commercial", icon: Store, target: "upgrade-commercial" },
  { id: "pitch", label: "Pitch & safety", icon: Wrench, target: "upgrade-pitch" },
] as const;
const FACILITY_SUMMARY_TABS = [
  { id: "overview", label: "Overview" },
  { id: "capacity", label: "Capacity" },
  { id: "revenue", label: "Revenue" },
  { id: "plan", label: "Build plan" },
  { id: "facilities", label: "Facilities" },
  { id: "finances", label: "Finances" },
] as const;
const PROGRAM_FACILITIES: { key: "academyLevel" | "trainingLevel" | "scoutLevel"; name: string; detail: string; icon: typeof Store }[] = [
  { key: "academyLevel", name: "Academy programme", detail: "Coaching, recruitment reach and annual intake quality", icon: GraduationCap },
  { key: "trainingLevel", name: "Training & development", detail: "First-team coaching standards and player growth", icon: Dumbbell },
  { key: "scoutLevel", name: "Scouting network", detail: "Wider coverage and lower report costs", icon: Search },
];
const LEVEL_FACILITIES: { key: keyof Stadium; name: string; detail: string; unitCost: number; icon: typeof Store; group: "commercial" | "development"; asset?: StadiumFacilityKey }[] = [
  { key: "carParkLevel", asset: "carPark", name: "Car parks", detail: "Gravel terraces, marked bays and structured parking", unitCost: 520_000, icon: Building2, group: "commercial" },
  { key: "superstoreLevel", asset: "superstore", name: "Superstore", detail: "A recognisable club shop with a chosen frontage", unitCost: 390_000, icon: Store, group: "commercial" },
  { key: "restaurantLevel", asset: "restaurant", name: "Restaurants", detail: "Matchday dining with year-round trade", unitCost: 620_000, icon: Store, group: "commercial" },
  { key: "hotelLevel", asset: "hotel", name: "Stadium hotel", detail: "Rooms, events and a visible hotel profile", unitCost: 1_450_000, icon: Building2, group: "commercial" },
  { key: "fanZoneLevel", asset: "fanZone", name: "Supporters’ fan zone", detail: "Food, events and family facilities", unitCost: 360_000, icon: Store, group: "commercial" },
  { key: "museumLevel", asset: "museum", name: "Club museum", detail: "Tours and club-history exhibitions", unitCost: 310_000, icon: Building2, group: "commercial" },
  { key: "transportHubLevel", asset: "transportHub", name: "Transport hub", detail: "Rail, coach and active travel links", unitCost: 880_000, icon: Building2, group: "commercial" },
  { key: "siteRoadLevel", name: "Roads & pedestrian routes", detail: "Build the approach road, perimeter drive and landscaped walkways", unitCost: 245_000, icon: MapPinned, group: "commercial" },
  { key: "concourseLevel", name: "Concourse upgrade", detail: "Wider concourses and better kiosks", unitCost: 470_000, icon: Store, group: "commercial" },
  { key: "scoreboardLevel", name: "Scoreboard", detail: "Larger, sharper match presentation", unitCost: 235_000, icon: Building2, group: "commercial" },
  { key: "ledBoardsLevel", name: "LED advertising", detail: "Digital perimeter sponsorship", unitCost: 430_000, icon: Building2, group: "commercial" },
  { key: "securityLevel", name: "Safety systems", detail: "Turnstiles, cameras and stewarding", unitCost: 180_000, icon: BadgeCheck, group: "commercial" },
  { key: "groundskeepingLevel", name: "Grounds team", detail: "More frequent pitch care and upkeep", unitCost: 275_000, icon: Wrench, group: "commercial" },
  { key: "trainingCentreLevel", asset: "trainingGround", name: "First-team training centre", detail: "Gym, recovery suites and performance analysis", unitCost: 1_100_000, icon: Dumbbell, group: "development" },
  { key: "trainingPitchesLevel", asset: "trainingPitches", name: "Training pitches", detail: "Build grass, hybrid or all-weather practice fields", unitCost: 780_000, icon: Activity, group: "development" },
  { key: "academyCampusLevel", asset: "academy", name: "Academy campus", detail: "Classrooms, coaching rooms and youth changing", unitCost: 920_000, icon: GraduationCap, group: "development" },
  { key: "youthStadiumLevel", asset: "youthStadium", name: "Youth stadium", detail: "A dedicated ground for academy fixtures", unitCost: 1_250_000, icon: Trophy, group: "development" },
];

type Props = { career: Career; setCareer: (career: Career) => void };
export type Draft = Stadium & { standTiers: StandTiers; standDesigns: StandDesigns; standFacades: StandFacades; standFrontages: StandFrontages; standSeatColors: StandSeatColors; standNames: StandNames; standRoofs: StandRoofs; executiveBoxesBySide: ExecutiveBoxesBySide; cornerStands: CornerStands; cornerStandDesigns: CornerStandDesigns; facilityPlan: StadiumFacilityPlan; underfloorHeating: boolean; pitchSurface: "Natural grass" | "Hybrid 5G"; pitchCondition: number; carParkLevel: number; superstoreLevel: number; restaurantLevel: number; hotelLevel: number; fanZoneLevel: number; museumLevel: number; transportHubLevel: number; siteRoadLevel: number; trainingCentreLevel: number; trainingPitchesLevel: number; academyCampusLevel: number; youthStadiumLevel: number; concourseLevel: number; scoreboardLevel: number; ledBoardsLevel: number; securityLevel: number; groundskeepingLevel: number };
const StadiumScene = dynamic(() => import("./stadium-scene"), { ssr: false, loading: () => null });
const MONEY = (value: number) => `£${Math.round(value).toLocaleString("en-GB")}`;

function makeDraft(stadium: Stadium, clubColor = "#b8ca62", clubId?: string): Draft {
  return {
    ...stadium,
    acquiredLand: [...(stadium.acquiredLand ?? [])],
    standTiers: stadium.standTiers ?? { north: stadium.tiers, east: stadium.tiers, south: stadium.tiers, west: stadium.tiers },
    standDesigns: stadium.standDesigns ?? defaultStandDesigns(stadium.architecture, clubId),
    standFacades: stadium.standFacades ?? defaultStandFacades(stadium.standDesigns ?? defaultStandDesigns(stadium.architecture, clubId)),
    standFrontages: stadium.standFrontages ?? defaultStandFrontages(),
    standSeatColors: stadium.standSeatColors ?? defaultStandSeatColors(clubColor),
    standNames: stadium.standNames ?? defaultStandNames(stadium.name),
    standRoofs: stadium.standRoofs ?? defaultStandRoofs(stadium.roof),
    executiveBoxesBySide: stadium.executiveBoxesBySide ?? defaultExecutiveBoxes(stadium.boxes),
    boxes: Object.values(stadium.executiveBoxesBySide ?? defaultExecutiveBoxes(stadium.boxes)).reduce((sum, value) => sum + value, 0),
    cornerStands: stadium.cornerStands ?? { northWest: stadium.corners, northEast: stadium.corners, southWest: stadium.corners, southEast: stadium.corners },
    cornerStandDesigns: stadium.cornerStandDesigns ?? { northWest: "curved-corner", northEast: "curved-corner", southWest: "curved-corner", southEast: "curved-corner" },
    facilityPlan: normalizeFacilityPlan(stadium.facilityPlan ?? defaultFacilityPlan()),
    underfloorHeating: stadium.underfloorHeating ?? false,
    pitchSurface: stadium.pitchSurface ?? "Natural grass",
    pitchCondition: stadium.pitchCondition ?? 82,
    carParkLevel: stadium.carParkLevel ?? Number(stadium.carPark), superstoreLevel: stadium.superstoreLevel ?? Number(stadium.superstore),
    restaurantLevel: stadium.restaurantLevel ?? Number(stadium.restaurant), hotelLevel: stadium.hotelLevel ?? Number(stadium.hotel),
    fanZoneLevel: stadium.fanZoneLevel ?? 0, museumLevel: stadium.museumLevel ?? 0, transportHubLevel: stadium.transportHubLevel ?? 0,
    trainingCentreLevel: stadium.trainingCentreLevel ?? 0, trainingPitchesLevel: stadium.trainingPitchesLevel ?? 0,
    academyCampusLevel: stadium.academyCampusLevel ?? 0, youthStadiumLevel: stadium.youthStadiumLevel ?? 0,
    siteRoadLevel: stadium.siteRoadLevel ?? 0,
    concourseLevel: stadium.concourseLevel ?? 1, scoreboardLevel: stadium.scoreboardLevel ?? 1, ledBoardsLevel: stadium.ledBoardsLevel ?? 0,
    securityLevel: stadium.securityLevel ?? 1, groundskeepingLevel: stadium.groundskeepingLevel ?? 1,
  };
}

export function createStadiumDraft(stadium: Stadium, clubColor: string, clubId: string) {
  return makeDraft(stadium, clubColor, clubId);
}

function createNewGroundDraft(stadium: Stadium, clubColor: string, clubId: string, city: string) {
  const name = `${city} Stadium`;
  const standDesigns = defaultStandDesigns(stadium.architecture, clubId);
  return makeDraft({
    ...stadium,
    name,
    groundSite: undefined,
    capacity: 12_000,
    tiers: 1,
    standing: false,
    roof: "Flat canopy",
    corners: false,
    seats: true,
    boxes: 0,
    floodlights: 2,
    pitchQuality: 3,
    drainage: 60,
    carPark: false,
    superstore: false,
    restaurant: false,
    hotel: false,
    standTiers: { north: 1, east: 1, south: 1, west: 1 },
    standDesigns,
    standFacades: defaultStandFacades(standDesigns),
    standFrontages: defaultStandFrontages(),
    standSeatColors: defaultStandSeatColors(clubColor),
    standNames: defaultStandNames(name),
    standRoofs: defaultStandRoofs("Flat canopy"),
    executiveBoxesBySide: defaultExecutiveBoxes(0),
    cornerStands: { northWest: false, northEast: false, southWest: false, southEast: false },
    cornerStandDesigns: { northWest: "curved-corner", northEast: "curved-corner", southWest: "curved-corner", southEast: "curved-corner" },
    facilityPlan: defaultFacilityPlan(),
    underfloorHeating: false,
    pitchSurface: "Natural grass",
    pitchCondition: 100,
    carParkLevel: 0, superstoreLevel: 0, restaurantLevel: 0, hotelLevel: 0,
    fanZoneLevel: 0, museumLevel: 0, transportHubLevel: 0,
    trainingCentreLevel: 0, trainingPitchesLevel: 0, academyCampusLevel: 0, youthStadiumLevel: 0,
    siteRoadLevel: 0, concourseLevel: 1, scoreboardLevel: 1, ledBoardsLevel: 0,
    securityLevel: 1, groundskeepingLevel: 1,
    project: null,
  }, clubColor, clubId);
}

function NewStadiumSitePreview({ site, draft, selectedStand, onSelectSite, onDesignStand, zoomCommand }: { site: StadiumLandSide | null; draft: Draft; selectedStand: StandSide | null; onSelectSite: (side: StadiumLandSide) => void; onDesignStand: (side: StandSide) => void; zoomCommand?: { direction: "in" | "out"; sequence: number } }) {
  const [zoom, setZoom] = useState(1);
  useEffect(() => { if (zoomCommand) setZoom(value => Math.max(1, Math.min(2, value + (zoomCommand.direction === "in" ? .25 : -.25)))); }, [zoomCommand]);
  const proposedStands: { side: StandSide; label: string; x: number; y: number; width: number; height: number; rotate?: number }[] = [
    { side: "north", label: draft.standNames.north, x: 460, y: 145 - (14 + draft.standTiers.north * 7.5) / 2 + 3, width: 260, height: 14 + draft.standTiers.north * 7.5 },
    { side: "south", label: draft.standNames.south, x: 460, y: 285 + (14 + draft.standTiers.south * 7.5) / 2 + 3, width: 260, height: 14 + draft.standTiers.south * 7.5 },
    { side: "west", label: draft.standNames.west, x: 350 - (14 + draft.standTiers.west * 7.5) / 2, y: 215, width: 14 + draft.standTiers.west * 7.5, height: 140, rotate: -90 },
    { side: "east", label: draft.standNames.east, x: 570 + (14 + draft.standTiers.east * 7.5) / 2, y: 215, width: 14 + draft.standTiers.east * 7.5, height: 140, rotate: 90 },
  ];
  const standRect = (side: StandSide) => {
    const tierDepth = 14 + draft.standTiers[side] * 7.5;
    if (side === "north") return { x: 330, y: 145 - tierDepth, width: 260, height: tierDepth };
    if (side === "south") return { x: 330, y: 285, width: 260, height: tierDepth };
    if (side === "west") return { x: 350 - tierDepth, y: 145, width: tierDepth, height: 140 };
    return { x: 570, y: 145, width: tierDepth, height: 140 };
  };
  const standKeys = (event: React.KeyboardEvent<SVGGElement>, side: StandSide) => {
    if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onDesignStand(side); }
  };
  return <div className="new-stadium-site-preview">
    <div className="new-stadium-site-caption"><span>{site ? "NEW GROUND · SITE PLAN" : "EMPTY DEVELOPMENT SITE"}</span><strong>{site ? `${site.toUpperCase()} PLOT · ${draft.name}` : "Choose vacant land to begin"}</strong><small>{site ? "The plot was empty before this plan. Select a stand on the drawing to change its design; existing homes, buildings and roads remain in place." : "A full-size blank plot beyond the existing homes, buildings, roads and waterfront. Selecting it leaves the current neighborhood and ground in place."}</small></div>
    <svg viewBox={`${460 - 460 / zoom} ${215 - 215 / zoom} ${920 / zoom} ${430 / zoom}`} role="group" aria-label={site ? `Proposed ${draft.name} stadium plan on vacant ${site} land` : "Empty stadium development land, with roads kept outside the vacant plot"}>
      <defs>
        <pattern id="new-site-grass" width="34" height="28" patternUnits="userSpaceOnUse">
          <path d="M5 23l2-5m8 8 1-4m9 0 2-6m5 9 1-4" fill="none" stroke="#c0ce91" strokeOpacity=".13" strokeWidth="1.4" />
        </pattern>
        <linearGradient id="new-site-ground" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#66845a" /><stop offset=".54" stopColor="#526e4c" /><stop offset="1" stopColor="#405b43" /></linearGradient>
        <linearGradient id="new-site-road" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#555b59" /><stop offset=".5" stopColor="#343d40" /><stop offset="1" stopColor="#555b59" /></linearGradient>
      </defs>
      <rect width="920" height="430" fill="#182129" />
      <path d="M0 45H920M0 385H920" stroke="url(#new-site-road)" strokeWidth="42" />
      <path d="M0 45H920M0 385H920" stroke="#d5c99e" strokeWidth="1.5" strokeDasharray="20 18" opacity=".58" />
      <path d="M60 82H860V348H60Z" fill="url(#new-site-ground)" stroke="#d7cfaa" strokeWidth="2" strokeDasharray="10 7" />
      <path d="M60 82H860V348H60Z" fill="url(#new-site-grass)" />
      <path d="M72 94H848V336H72Z" fill="none" stroke="#d9d8b5" strokeOpacity=".2" strokeWidth="1" />
      {site && <g className="new-site-stadium-plan" aria-label="Proposed stadium layout on vacant land">
        <rect x="319" y="134" width="282" height="162" rx="5" fill="#26352c" stroke="#b4a879" strokeWidth="2" />
        {proposedStands.map(({ side, label, rotate, x: labelX, y: labelY }) => {
          const rect = standRect(side);
          const tiers = Math.max(1, Math.min(4, draft.standTiers[side]));
          const selected = selectedStand === side;
          const seatColor = draft.standSeatColors[side];
          return <g key={side} className={selected ? "new-site-stand is-selected" : "new-site-stand"} role="button" tabIndex={0} aria-label={`Design ${label}, ${tiers} tier${tiers === 1 ? "" : "s"}`} onClick={() => onDesignStand(side)} onKeyDown={(event) => standKeys(event, side)}>
            <title>{label} · {tiers} tier{tiers === 1 ? "" : "s"} · Select to edit this stand</title>
            <rect x={rect.x} y={rect.y} width={rect.width} height={rect.height} rx="3" fill="#46575b" stroke={selected ? "#f3d779" : "#a9b6aa"} strokeWidth={selected ? "3" : "1.6"} />
            {Array.from({ length: tiers }, (_, tier) => {
              const inset = 3 + tier * 3.2;
              return <rect key={tier} x={rect.x + inset} y={rect.y + inset} width={Math.max(5, rect.width - inset * 2)} height={Math.max(4, rect.height - inset * 2)} rx="1.5" fill={seatColor} opacity={0.78 - tier * 0.08} stroke="#e6e0cc" strokeOpacity=".32" strokeWidth=".6" />;
            })}
            <path d={side === "north" ? `M${rect.x + 5} ${rect.y + 3}H${rect.x + rect.width - 5}` : side === "south" ? `M${rect.x + 5} ${rect.y + rect.height - 3}H${rect.x + rect.width - 5}` : side === "west" ? `M${rect.x + 3} ${rect.y + 5}V${rect.y + rect.height - 5}` : `M${rect.x + rect.width - 3} ${rect.y + 5}V${rect.y + rect.height - 5}`} fill="none" stroke="#d4d7c8" strokeWidth="2" strokeOpacity=".78" />
            <text x={labelX} y={labelY} transform={rotate ? `rotate(${rotate} ${labelX} ${labelY})` : undefined} textAnchor="middle" fill="#fff8df" stroke="#202b28" strokeWidth="3" paintOrder="stroke" fontSize="8" fontWeight="700" letterSpacing=".45">{label.length > 22 ? `${label.slice(0, 20)}…` : label}</text>
          </g>;
        })}
        <rect x="350" y="145" width="220" height="140" fill="#238149" stroke="#edf2df" strokeWidth="2" />
        <path d="M350 215H570M460 145V285" stroke="#eaf2df" strokeOpacity=".82" strokeWidth="1.6" />
        <circle cx="460" cy="215" r="22" fill="none" stroke="#eaf2df" strokeOpacity=".85" strokeWidth="1.5" />
        <circle cx="460" cy="215" r="2" fill="#eef3dc" />
        <path d="M350 179H375V251H350M570 179H545V251H570M350 192H362V238H350M570 192H558V238H570" fill="none" stroke="#eaf2df" strokeOpacity=".8" strokeWidth="1.5" />
        <rect x="326" y="201" width="5" height="28" fill="#e3e4d6" /><rect x="589" y="201" width="5" height="28" fill="#e3e4d6" />
        <g transform="translate(671 96)"><rect width="169" height="35" rx="5" fill="#15211dcc" stroke="#a9b58d" strokeOpacity=".75" /><text x="12" y="14" fill="#e8d27e" fontSize="8" fontWeight="700" letterSpacing="1">PROPOSED GROUND</text><text x="12" y="27" fill="#e4ebdc" fontSize="10" fontWeight="700">{draft.capacity.toLocaleString("en-GB")} seats · {Math.max(...Object.values(draft.standTiers))} tier max</text></g>
      </g>}
      {[ [60,82], [860,82], [60,348], [860,348] ].map(([x, y], index) => <g key={`survey-${index}`} transform={`translate(${x} ${y})`}>
        <path d="M0 0h18M0 0v18" fill="none" stroke="#f1d47b" strokeWidth="3" />
        <circle cx="0" cy="0" r="4" fill="#f1d47b" stroke="#28362a" strokeWidth="1.5" />
      </g>)}
      <g transform="translate(82 108)"><rect width="156" height="31" rx="5" fill="#15211dcc" stroke="#d6c472" strokeOpacity=".78" /><text x="13" y="13" fill="#e8d27e" fontSize="9" fontWeight="700" letterSpacing="1.6">VACANT DEVELOPMENT LAND</text><text x="13" y="24" fill="#e3eadb" fontSize="8" letterSpacing=".7">CLEAR SITE · NO EXISTING BUILDINGS</text></g>
      <text x="460" y="67" textAnchor="middle" fill="#e8d27e" fontSize="11" letterSpacing="2">PUBLIC ROAD · RETAINED</text><text x="460" y="409" textAnchor="middle" fill="#e8d27e" fontSize="11" letterSpacing="2">PUBLIC ROAD · RETAINED</text>
    </svg>
    <div className="new-stadium-site-actions"><div><strong>{site ? "Empty plot selected" : "Pick an empty plot"}</strong><small>{site ? "Tap a stand on the site plan to edit it." : "All current buildings remain where they are."}</small></div>{STADIUM_LAND_SIDES.map((item) => <button type="button" key={item.id} className={site === item.id ? "active" : ""} aria-pressed={site === item.id} onClick={() => onSelectSite(item.id)}>{item.label}</button>)}</div>
    {site && <div className="new-stadium-stand-anchors" aria-label="Choose a stand to design">{SIDES.map((side) => <button type="button" key={side.id} onClick={() => onDesignStand(side.id)}>Design {side.label}</button>)}</div>}
  </div>;
}

function StandProfileArt({ designId, tiers, color, className }: { designId: StandDesignId; tiers: number; color: string; className?: string }) {
  const design = getStandDesign(designId);
  const uniqueId = useId().replaceAll(":", "");
  const structure = STAND_STRUCTURES[design.profile];
  const levels = Math.max(1, Math.min(4, tiers));
  const width = Math.min(160, 135 * structure.spanFactor);
  const left = (200 - width) / 2;
  const right = left + width;
  const giant = design.profile === "giant-end";
  const height = giant ? 56 : structure.rowFactor < 0.8 ? 30 : structure.rowFactor > 1.12 ? 48 : 40;
  const baseY = 78;
  const topY = baseY - height;
  const roofed = design.profile !== "terrace" && design.profile !== "open-bank";
  const roofHigh = topY - (giant ? 10 : structure.overhang > 10 ? 11 : 7);
  const frame = design.profile === "truss" || design.profile === "modular" || design.profile === "ribbon" || giant;
  const glazed = design.profile === "glass" || design.profile === "hospitality" || design.profile === "asymmetric";
  const brick = design.profile === "heritage" || design.profile === "brick-pavilion";
  const modular = design.profile === "modular";
  const standing = design.profile === "standing";
  const seatColor = color;
  return <svg className={className} viewBox="0 0 200 96" role="img" aria-label={`${design.name}, ${levels} tier${levels === 1 ? "" : "s"} structural preview`}>
    <defs>
      <linearGradient id={`stand-art-sky-${uniqueId}`} x1="0" x2="0.8" y1="0" y2="1"><stop stopColor="#627c6e" /><stop offset="1" stopColor="#24352d" /></linearGradient>
      <linearGradient id={`stand-art-deck-${uniqueId}`} x1="0" x2="1" y1="0" y2="1"><stop stopColor={seatColor} /><stop offset="1" stopColor="#17251d" /></linearGradient>
    </defs>
    <rect width="200" height="96" fill={`url(#stand-art-sky-${uniqueId})`} />
    <path d="M8 83H192" stroke="#9aab91" strokeWidth="1" opacity=".7" />
    <ellipse cx="101" cy="84" rx={width * 0.47} ry="5" fill="#07100c" opacity=".55" />
    {Array.from({ length: levels }, (_, tier) => {
      const deckHeight = height / levels;
      const tierBottom = baseY - tier * deckHeight;
      const tierTop = tierBottom - deckHeight + 2;
      const outerL = left + tier * (giant ? 4 : 2.8);
      const outerR = right - tier * (giant ? 1.8 : 2.8);
      const innerL = left + width * (giant ? 0.36 : 0.28);
      const innerR = right - width * 0.1;
      const deck = `M${outerL} ${tierBottom} L${innerL} ${tierTop} L${innerR} ${tierTop + 2} L${outerR} ${tierBottom}Z`;
      const lines = Array.from({ length: giant ? 12 : 7 }, (_, row) => {
        const t = (row + 1) / (giant ? 13 : 8);
        const y = tierBottom - t * (deckHeight - 4);
        const x1 = outerL + (innerL - outerL) * t + 2;
        const x2 = outerR + (innerR - outerR) * t - 2;
        return <path key={`${tier}-${row}`} d={`M${x1} ${y} L${x2} ${y}`} stroke={row % 2 ? "#d7d8c5" : seatColor} strokeWidth={giant ? 1.35 : 1.7} opacity=".92" />;
      });
      return <g key={tier}>
        <path d={deck} fill={`url(#stand-art-deck-${uniqueId})`} stroke="#d8dec9" strokeWidth="1.3" />
        {lines}
        {tier < levels - 1 && <path d={`M${outerL - 1} ${tierBottom + 1} L${outerR + 1} ${tierBottom + 1}`} stroke="#f1dda2" strokeWidth="2.2" />}
      </g>;
    })}
    <path d={`M${left - 2} ${baseY - 1} H${right + 2} V84 H${left - 2}Z`} fill={brick ? "#9b6d4e" : glazed ? "#8db5ae" : "#455850"} stroke="#e4d2a5" strokeWidth="1" opacity={glazed ? ".82" : ".97"} />
    {brick && <g stroke="#c19570" strokeWidth=".7" opacity=".78">{Array.from({ length: 4 }, (_, row) => <path key={`course-${row}`} d={`M${left + 4} ${80 + row} H${right - 4}`} />)}{Array.from({ length: 5 }, (_, bay) => <path key={`joint-${bay}`} d={`M${left + 11 + bay * (width - 22) / 5} 80 V${81 + bay % 2 * 2}`} />)}</g>}
    {glazed && Array.from({ length: 11 }, (_, index) => <path key={index} d={`M${left + 7 + index * (width - 14) / 10} ${baseY} V84`} stroke="#d5e5db" strokeWidth=".7" opacity=".9" />)}
    {design.profile === "hospitality" && <g><path d={`M${left + 9} ${baseY - 13} H${right - 9} V${baseY - 7} H${left + 9}Z`} fill="#314d46" stroke="#d9bd78" strokeWidth="1" />{Array.from({ length: 7 }, (_, index) => <rect key={index} x={left + 13 + index * (width - 32) / 7} y={baseY - 12} width="4" height="4" fill="#b9d4c7" />)}</g>}
    {standing && Array.from({ length: Math.min(4, levels) }, (_, index) => <path key={index} d={`M${left + 7 + index * 2} ${baseY - 4 - index * height / levels} H${right - 7 - index * 2}`} stroke="#e0bd65" strokeWidth="1.2" />)}
    {modular && <g stroke="#e4e5d5" strokeWidth="1.25" fill="none">{[-1, 0, 1].map((bay) => <path key={bay} d={`M${100 + bay * width * .27} ${baseY} V${topY + 4} M${91 + bay * width * .27} ${baseY - 2} H${109 + bay * width * .27}`} />)}</g>}
    {roofed && <path d={design.profile === "bowl" || design.profile === "crescent" ? `M${left - 12} ${roofHigh + 5} Q100 ${roofHigh - 12} ${right + 12} ${roofHigh + 5}` : `M${left - (structure.overhang / 2)} ${roofHigh + (design.profile === "asymmetric" ? 7 : 3)} L${right + structure.overhang / 2} ${roofHigh - (design.profile === "asymmetric" ? 6 : 1)}`} fill="none" stroke={design.profile === "glass" ? "#d6e6da" : "#d4d6c5"} strokeWidth={design.profile === "ribbon" || giant ? 4 : 3} strokeLinecap="round" />}
    {frame && <g stroke={design.profile === "modular" ? "#d7dac5" : "#c7b878"} strokeWidth={giant ? 2.1 : 1.4} fill="none"><path d={`M${left + 9} ${baseY - 2} L${left + 21} ${topY - 2} L${left + 34} ${baseY - 2} M${right - 35} ${baseY - 2} L${right - 22} ${topY - 2} L${right - 9} ${baseY - 2}`} />{design.profile === "truss" && <path d={`M${left + 13} ${baseY - 6} L${left + 25} ${baseY - 6} L${left + 21} ${topY + 2}Z M${right - 13} ${baseY - 6} L${right - 25} ${baseY - 6} L${right - 21} ${topY + 2}Z`} />}</g>}
  </svg>;
}

function StandBlueprint({ designId, tiers, seating, color }: { designId: StandDesignId; tiers: number; seating: boolean; color: string }) {
  return <span className={`stand-render-thumb ${seating ? "seated" : "terrace"}`}>
    <StandProfileArt designId={designId} tiers={tiers} color={color} className="stand-blueprint" />
  </span>;
}

function StandGalleryPhoto({ designId, tiers, color }: { designId: StandDesignId; tiers: number; color: string }) {
  const design = getStandDesign(designId);
  const index = Math.max(0, STAND_DESIGN_OPTIONS.findIndex((option) => option.id === designId));
  const atlasIndex = index % 12;
  const cell = atlasIndex % 6;
  const column = cell % 3;
  const row = Math.floor(cell / 3);
  const image = atlasIndex < 6 ? "/stadium-stand-options.png" : "/stadium-stand-options-2.png";
  return <span className="stand-gallery-art" role="img" aria-label={`${design.name}, ${tiers} tier${tiers === 1 ? "" : "s"} example`} style={{ backgroundImage: `linear-gradient(0deg,#08120fe8,transparent 65%),url("${image}")`, backgroundSize: "100% 100%,300% 200%", backgroundPosition: `center,${column * 50}% ${row * 100}%` }}><span className="stand-photo-tier">{tiers} TIER{tiers === 1 ? "" : "S"}</span><span className="stand-photo-seat"><i style={{ backgroundColor: color }} />SEAT FINISH</span></span>;
}

const FACILITY_PHOTO_CELLS: Record<StadiumFacilityKey, [number, number]> = {
  carPark: [1, 0], superstore: [0, 0], restaurant: [2, 0], hotel: [0, 1], fanZone: [2, 1], museum: [1, 1], transportHub: [1, 0],
  trainingGround: [0, 0], trainingPitches: [2, 1], academy: [0, 1], youthStadium: [2, 1],
};
const FACILITY_SIZE_CAPTION: Record<FacilitySize, string> = { Compact: "72% footprint", Standard: "Standard plot", Flagship: "165% footprint" };

function FacilitySizePhoto({ asset, size }: { asset: StadiumFacilityKey; size: FacilitySize }) {
  const [column, row] = FACILITY_PHOTO_CELLS[asset];
  const scale = facilitySizeFactor(size);
  return <span className={`facility-size-visual size-${size.toLowerCase()}`} aria-hidden="true"><i style={{ backgroundImage: "url('/stadium-facilities-contact-sheet.png')", backgroundSize: "300% 200%", backgroundPosition: `${column * 50}% ${row * 100}%`, transform: `scale(${scale})` }} /></span>;
}

function CornerBlueprint({ connected, color }: { connected: boolean; color: string }) {
  return <span className={`corner-render-thumb ${connected ? "connected" : "open"}`} role="img" aria-label={connected ? "Enclosed curved corner stand preview" : "Open stadium corner preview"} style={{ backgroundImage: `linear-gradient(0deg, #09120f88, transparent 40%), url("/stadium-stand-options.png")`, backgroundSize: "100% 100%, 300% 200%", backgroundPosition: "center, 50% 100%", outlineColor: color }} />;
}

export default function StadiumArchitect({ career, setCareer }: Props) {
  const [zoomCommand, setZoomCommand] = useState<{ direction: "in" | "out"; sequence: number }>();
  const club = getClub(career);
  const stadium = club.stadium;
  const seatColorOptions = useMemo(() => [
    { label: "Club home colour", value: club.colors[0] },
    { label: "Club away colour", value: club.colors[1] },
    { label: "Signal red", value: "#c92e42" },
    { label: "Royal blue", value: "#245ca8" },
    { label: "Pine green", value: "#167453" },
    { label: "Sun gold", value: "#d4a72f" },
    { label: "Violet", value: "#6743a4" },
    { label: "Ivory", value: "#e4dfc9" },
    { label: "Antique gold", value: "#d2aa4c" },
    { label: "Garnet red", value: "#9a3b37" },
    { label: "Harbour blue", value: "#375b83" },
    { label: "Midnight charcoal", value: "#252c2b" },
  ].filter((option, index, options) => options.findIndex((candidate) => candidate.value.toLowerCase() === option.value.toLowerCase()) === index), [club.colors]);
  const [draft, setDraft] = useState<Draft>(() => { const current = normalizeCareer(career).clubs.find((item) => item.id === career.clubId)!.stadium; return makeDraft({ ...current, ...(current.project?.upgrades ?? {}) }, club.colors[0], club.id); });
  const [stadiumSceneReady, setStadiumSceneReady] = useState(false);
  const [newStadiumMode, setNewStadiumMode] = useState(false);
  const [newStadiumSiteSide, setNewStadiumSiteSide] = useState<StadiumLandSide | null>(null);
  const newGroundProjectSubmittedRef = useRef(false);
  const [message, setMessage] = useState("");
  const [pickerSide, setPickerSide] = useState<StandSide | null>(null);
  const [selectedStand, setSelectedStand] = useState<StandSide | null>(null);
  const [editingStand, setEditingStand] = useState<StandSide | null>(null);
  const [selectedFacility, setSelectedFacility] = useState<StadiumFacilityKey | null>(null);
  const [placementFacility, setPlacementFacility] = useState<StadiumFacilityKey | null>(null);
  const [activeUpgradeTool, setActiveUpgradeTool] = useState<(typeof UPGRADE_TOOLS)[number]["id"] | null>("stands");
  const [summaryTab, setSummaryTab] = useState<(typeof FACILITY_SUMMARY_TABS)[number]["id"]>("overview");
  const [placementBaseline, setPlacementBaseline] = useState<{ key: StadiumFacilityKey; levelKey: keyof Stadium; beforeLevel: number; before?: { x: number; z: number } } | null>(null);
  const [placementDecision, setPlacementDecision] = useState<{ key: StadiumFacilityKey; levelKey: keyof Stadium; beforeLevel: number; before?: { x: number; z: number }; placed: { x: number; z: number } } | null>(null);
  const selectStand = useCallback((side: StandSide) => {
    setSelectedStand(side);
    // A click on the 3D stand or its quick-select card should go straight to
    // the upgrade choices. Details remain available as a separate action.
    setPickerSide(side);
    setEditingStand(null);
    setActiveUpgradeTool("stands");
    requestAnimationFrame(() => {
      const target = document.getElementById(`stand-design-${side}`);
      if (!target) return;
      target.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
        block: "nearest", inline: "nearest",
      });
    });
  }, []);
  useEffect(() => { if (!newStadiumMode) setDraft(makeDraft({ ...stadium, ...(stadium.project?.upgrades ?? {}) }, club.colors[0], club.id)); }, [career.clubId, stadium.capacity, stadium.tiers, stadium.project?.weeksLeft, club.colors, club.id, newStadiumMode]);
  useEffect(() => {
    if (!newGroundProjectSubmittedRef.current || stadium.project || !stadium.groundSite) return;
    newGroundProjectSubmittedRef.current = false;
    setNewStadiumMode(false);
    setNewStadiumSiteSide(null);
    setDraft(makeDraft(stadium, club.colors[0], club.id));
    setMessage("The new ground has opened on its vacant plot. Existing homes, buildings and roads remain in place.");
  }, [stadium.project, stadium.groundSite, club.colors, club.id]);

  const cost = useMemo(() => {
    const currentDesigns = stadium.standDesigns ?? defaultStandDesigns(stadium.architecture, club.id);
    const currentFacades = stadium.standFacades ?? defaultStandFacades(currentDesigns);
    const currentFrontages = stadium.standFrontages ?? defaultStandFrontages();
    const currentSeatColors = stadium.standSeatColors ?? defaultStandSeatColors(club.colors[0]);
    const currentNames = stadium.standNames ?? defaultStandNames(stadium.name);
    const currentRoofs = stadium.standRoofs ?? defaultStandRoofs(stadium.roof);
    const currentBoxes = stadium.executiveBoxesBySide ?? defaultExecutiveBoxes(stadium.boxes);
    const currentCornerDesigns = stadium.cornerStandDesigns ?? { northWest: "curved-corner", northEast: "curved-corner", southWest: "curved-corner", southEast: "curved-corner" };
    if (newStadiumMode) {
      const ownedLand = new Set(stadium.acquiredLand ?? []);
      const siteCost = newStadiumSiteSide && !ownedLand.has(newStadiumSiteSide)
        ? siteParcelAcquisitionCost(stadium.siteSetting, newStadiumSiteSide, 12_000)
        : 0;
      const standCost = SIDES.reduce((sum, side) => sum + getStandBuildCost(draft.standDesigns[side.id], draft.standTiers[side.id], 12_000), 0);
      const finishCost = SIDES.length * 275_000 + SIDES.reduce((sum, side) => sum + ROOF_COST[draft.standRoofs[side.id]], 0);
      const cornerCost = CORNERS.reduce((sum, corner) => sum + (draft.cornerStands[corner.id] ? 265_000 + (draft.cornerStandDesigns[corner.id] === "curved-corner" ? 0 : 145_000) : 0), 0);
      const boxCost = Object.values(draft.executiveBoxesBySide).reduce((sum, count) => sum + count * 18_000, 0);
      const facilityCost = LEVEL_FACILITIES.reduce((sum, item) => {
        const level = Number(draft[item.key] ?? 0);
        const layout = item.asset ? draft.facilityPlan[item.asset] : null;
        return sum + level * item.unitCost * (layout ? facilityBuildFactor(layout) : 1);
      }, 0);
      const equipmentCost = draft.floodlights * 145_000 + Math.max(0, draft.pitchQuality - 3) * 150_000 + Math.max(0, (draft.drainage - 60) / 20) * 65_000 + (draft.pitchSurface === "Hybrid 5G" ? 1_050_000 : 0) + (draft.underfloorHeating ? 1_300_000 : 0);
      return 5_500_000 + siteCost + standCost + finishCost + cornerCost + boxCost + facilityCost + equipmentCost;
    }
    const standCost = SIDES.reduce((sum, side) => {
      const currentTier = stadium.standTiers?.[side.id] ?? stadium.tiers;
      return sum + (draft.standDesigns[side.id] === currentDesigns[side.id]
        ? getStandTierChangeCost(draft.standDesigns[side.id], currentTier, draft.standTiers[side.id], stadium.capacity)
        : getStandBuildCost(draft.standDesigns[side.id], draft.standTiers[side.id], stadium.capacity));
    }, 0);
    const finishCost = SIDES.reduce((sum, side) => sum + (draft.standFacades[side.id] === currentFacades[side.id] ? 0 : 330_000) + (draft.standFrontages[side.id] === currentFrontages[side.id] ? 0 : 285_000) + (draft.standSeatColors[side.id] === currentSeatColors[side.id] ? 0 : 72_000) + (draft.standNames[side.id] === currentNames[side.id] ? 0 : 18_000), 0);
    const roofCost = SIDES.reduce((sum, side) => sum + (draft.standDesigns[side.id] !== currentDesigns[side.id] || draft.standRoofs[side.id] === currentRoofs[side.id] ? 0 : ROOF_COST[draft.standRoofs[side.id]]), 0);
    const boxCost = SIDES.reduce((sum, side) => sum + Math.abs(draft.executiveBoxesBySide[side.id] - currentBoxes[side.id]) * 18_000, 0);
    const cornerCost = CORNERS.reduce((sum, corner) => sum + (draft.cornerStands[corner.id] !== (stadium.cornerStands?.[corner.id] ?? stadium.corners) ? 265_000 : 0), 0);
    const cornerDesignCost = CORNERS.reduce((sum, corner) => sum + (draft.cornerStands[corner.id] && draft.cornerStandDesigns[corner.id] !== currentCornerDesigns[corner.id] ? 145_000 : 0), 0);
    const oldFacilityPlan = normalizeFacilityPlan(stadium.facilityPlan);
    const facilityCost = LEVEL_FACILITIES.reduce((sum, item) => {
      const previousLevel = Number(stadium[item.key] ?? 0);
      const nextLevel = Number(draft[item.key] ?? 0);
      const layout = item.asset ? draft.facilityPlan[item.asset] : null;
      const previousLayout = item.asset ? oldFacilityPlan[item.asset] : null;
      const constructionCost = layout ? Math.abs(nextLevel - previousLevel) * item.unitCost * facilityBuildFactor(layout) : Math.abs(nextLevel - previousLevel) * item.unitCost;
      const refitCost = layout && previousLayout && previousLevel > 0 && nextLevel > 0 ? facilityLayoutChangeCost(item.unitCost, previousLayout, layout) : 0;
      return sum + constructionCost + refitCost;
    }, 0);
    const seatingCost = (draft.seats !== stadium.seats ? 180_000 : 0) + (draft.standing !== stadium.standing ? 190_000 : 0);
    const ownedLand = new Set(stadium.acquiredLand ?? []);
    const landCost = (draft.acquiredLand ?? []).filter((side) => !ownedLand.has(side)).reduce((sum, side) => sum + siteParcelAcquisitionCost(stadium.siteSetting, side, stadium.capacity), 0);
    return standCost + finishCost + roofCost + boxCost + cornerCost + cornerDesignCost + facilityCost + landCost + seatingCost + Math.abs(draft.floodlights - stadium.floodlights) * 145_000 + Math.abs(draft.pitchQuality - stadium.pitchQuality) * 150_000 + Math.ceil(Math.abs(draft.drainage - stadium.drainage) / 20) * 65_000 + (draft.pitchSurface !== (stadium.pitchSurface ?? "Natural grass") ? 1_050_000 : 0) + (draft.underfloorHeating !== (stadium.underfloorHeating ?? false) ? 1_300_000 : 0) + (draft.pitchCondition === 100 && (stadium.pitchCondition ?? 82) < 100 ? 420_000 : 0);
  }, [club.colors, club.id, draft, newStadiumMode, newStadiumSiteSide, stadium]);
  const currentCommercialIncome = estimateStadiumCommercialIncome(stadium, club.reputation);
  const projectedCommercialIncome = estimateStadiumCommercialIncome(draft, club.reputation);
  const nextIncomePerExecutiveSuite = Math.round((350 + club.reputation * 1.2) * (0.65 + club.reputation / 100));
  const changed = cost > 0;
  const duration = Math.max(2, Math.ceil(cost / 850_000));
  const capacity = useMemo(() => {
    if (newStadiumMode) {
      const designFactor = SIDES.reduce((sum, side) => sum + standCapacityFactor(draft.standDesigns[side.id]), 0) / SIDES.length;
      const tierFactor = SIDES.reduce((sum, side) => sum + Math.max(0, draft.standTiers[side.id] - 1), 0) * 0.047;
      const cornerFactor = CORNERS.reduce((sum, corner) => sum + Number(draft.cornerStands[corner.id]), 0) * 0.014;
      const seatingFactor = !draft.seats ? 0.075 : 0;
      const standingFactor = draft.standing ? 0.035 : 0;
      return Math.max(5000, Math.round(12_000 * designFactor * (1 + tierFactor + cornerFactor + seatingFactor + standingFactor) / 100) * 100);
    }
    const currentDesigns = stadium.standDesigns ?? defaultStandDesigns(stadium.architecture, club.id);
    const designDelta = SIDES.reduce((sum, side) => sum + standCapacityFactor(draft.standDesigns[side.id]) - standCapacityFactor(currentDesigns[side.id]), 0) / SIDES.length;
    const tierDelta = SIDES.reduce((sum, side) => sum + draft.standTiers[side.id] - (stadium.standTiers?.[side.id] ?? stadium.tiers), 0) * 0.047;
    const cornerDelta = CORNERS.reduce((sum, corner) => sum + Number(draft.cornerStands[corner.id]) - Number(stadium.cornerStands?.[corner.id] ?? stadium.corners), 0) * 0.014;
    const seatingDelta = draft.seats === stadium.seats ? 0 : draft.seats ? -0.055 : 0.075;
    const standingDelta = draft.standing === stadium.standing ? 0 : draft.standing ? 0.035 : -0.025;
    return Math.max(5000, Math.round(stadium.capacity * (1 + designDelta + tierDelta + cornerDelta + seatingDelta + standingDelta) / 100) * 100);
  }, [club.id, draft, newStadiumMode, stadium]);

  const change = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((current) => ({ ...current, [key]: value }));
  const updateSideTier = (side: StandSide, delta: number) => change("standTiers", { ...draft.standTiers, [side]: Math.max(1, Math.min(4, draft.standTiers[side] + delta)) });
  const chooseStandDesign = (side: StandSide, designId: StandDesignId) => {
    const selectedDesign = getStandDesign(designId);
    setDraft((current) => ({
      ...current,
      standDesigns: { ...current.standDesigns, [side]: designId },
      standRoofs: { ...current.standRoofs, [side]: selectedDesign.roof },
      standTiers: { ...current.standTiers, [side]: selectedDesign.preferredTiers },
      standFacades: { ...current.standFacades, [side]: defaultStandFacades({ ...current.standDesigns, [side]: designId })[side] },
    }));
  };
  const updateFacilityLayout = <K extends keyof FacilityLayout>(key: StadiumFacilityKey, field: K, value: FacilityLayout[K]) => {
    if (field === "location") {
      setPlacementDecision((current) => current?.key === key ? null : current);
      setPlacementBaseline((current) => current?.key === key ? null : current);
    }
    setDraft((current) => {
    const layout = { ...current.facilityPlan[key], [field]: value };
    if (field === "location") layout.position = undefined;
    return { ...current, facilityPlan: { ...current.facilityPlan, [key]: layout } };
    });
  };
  const updateStandSetting = <K extends "standFacades" | "standFrontages" | "standSeatColors" | "standNames", V extends string>(map: K, side: StandSide, value: V) => setDraft((current) => ({ ...current, [map]: { ...current[map], [side]: value } }));
  const placeFacility = useCallback((key: StadiumFacilityKey, position: { x: number; z: number }) => {
    const baseline = placementBaseline?.key === key ? placementBaseline : undefined;
    const facility = LEVEL_FACILITIES.find((item) => item.asset === key);
    if (!facility) return;
    setPlacementDecision({ key, levelKey: facility.key, beforeLevel: baseline?.beforeLevel ?? Number(draft[facility.key] ?? 0), before: baseline?.before ?? draft.facilityPlan[key].position, placed: position });
    setDraft((current) => ({ ...current, facilityPlan: { ...current.facilityPlan, [key]: { ...current.facilityPlan[key], position } } }));
    setPlacementFacility(null);
    setPlacementBaseline(null);
  }, [draft, placementBaseline]);
  const confirmFacilityPlacement = () => { setPlacementDecision(null); setMessage("Building location confirmed. Submit the full campus plan for board approval when ready."); };
  const undoFacilityPlacement = () => {
    if (!placementDecision) return;
    const { key, before, beforeLevel, levelKey } = placementDecision;
    setDraft((current) => ({ ...current, [levelKey]: beforeLevel, facilityPlan: { ...current.facilityPlan, [key]: { ...current.facilityPlan[key], position: before } } }));
    setPlacementDecision(null);
    setPlacementBaseline(null);
    setMessage(`${FACILITY_DESIGNS[key].label} moved back to its previous plot.`);
  };
  const startFacilityPlacement = (asset: StadiumFacilityKey, levelKey: keyof Stadium, level: number, position?: { x: number; z: number }) => {
    if (placementDecision) return;
    if (placementFacility === asset) {
      setPlacementFacility(null);
      if (level === 0) change(levelKey, 0 as Stadium[typeof levelKey]);
      setPlacementBaseline(null);
      return;
    }
    setPlacementBaseline({ key: asset, levelKey, beforeLevel: level, before: position });
    if (level === 0) change(levelKey, 1 as Stadium[typeof levelKey]);
    setSelectedFacility(asset);
    setPlacementFacility(asset);
    setMessage("");
  };
  const updateStandRoof = (side: StandSide, roof: Roof) => setDraft((current) => ({ ...current, standRoofs: { ...current.standRoofs, [side]: roof } }));
  const updateExecutiveBoxes = (side: StandSide, delta: number) => setDraft((current) => {
    const executiveBoxesBySide = { ...current.executiveBoxesBySide, [side]: Math.max(0, Math.min(48, current.executiveBoxesBySide[side] + delta * 4)) };
    return { ...current, executiveBoxesBySide, boxes: Object.values(executiveBoxesBySide).reduce((sum, value) => sum + value, 0) };
  });
  const toggleCorner = (corner: CornerSide) => change("cornerStands", { ...draft.cornerStands, [corner]: !draft.cornerStands[corner] });
  const updateCornerDesign = (corner: CornerSide, design: StandDesignId) => change("cornerStandDesigns", { ...draft.cornerStandDesigns, [corner]: design });
  const startNewStadiumDesign = () => {
    if (stadium.project) return;
    setDraft(createNewGroundDraft(stadium, club.colors[0], club.id, club.city));
    setNewStadiumMode(true);
    setNewStadiumSiteSide(null);
    setSelectedStand(null);
    setPickerSide(null);
    setEditingStand(null);
    setSelectedFacility(null);
    setActiveUpgradeTool("land");
    setMessage("Choose an empty site first. The current ground stays in use until the new stadium is complete.");
  };
  const returnToCurrentStadium = () => {
    setNewStadiumMode(false);
    setNewStadiumSiteSide(null);
    setDraft(makeDraft({ ...stadium, ...(stadium.project?.upgrades ?? {}) }, club.colors[0], club.id));
    setMessage("Back to the current stadium plan.");
  };
  const chooseNewStadiumSite = (side: StadiumLandSide) => {
    if (newStadiumSiteSide !== side) {
      setSelectedStand(null);
      setPickerSide(null);
      setEditingStand(null);
    }
    setNewStadiumSiteSide(side);
    setDraft((current) => {
      const alreadyOwned = new Set(stadium.acquiredLand ?? []);
      const acquiredLand = (current.acquiredLand ?? []).filter((item) => item !== newStadiumSiteSide || alreadyOwned.has(item));
      if (!acquiredLand.includes(side)) acquiredLand.push(side);
      return { ...current, acquiredLand, groundSite: side };
    });
    setMessage(`${side[0].toUpperCase()}${side.slice(1)} vacant plot selected. Existing buildings remain untouched.`);
  };
  const toggleLandAcquisition = (side: StadiumLandSide) => {
    if (newStadiumMode) { chooseNewStadiumSite(side); return; }
    if (stadium.acquiredLand?.includes(side)) return;
    setDraft((current) => {
      const proposed = new Set(current.acquiredLand ?? []);
      if (proposed.has(side)) proposed.delete(side);
      else proposed.add(side);
      return { ...current, acquiredLand: [...proposed] };
    });
  };
  const changeEveryRoof = (roof: Roof) => setDraft((current) => ({ ...current, roof, standRoofs: { north: roof, east: roof, south: roof, west: roof } }));
  const build = () => {
    if (!changed || stadium.project) return;
    if (newStadiumMode && !newStadiumSiteSide) { setMessage("Choose one of the empty development plots before submitting a new stadium plan."); setActiveUpgradeTool("land"); return; }
    if (placementDecision) { setMessage("Confirm or undo the current building location before submitting the project."); return; }
    if (capacity < 5000 || draft.floodlights < 1) { setMessage("League rules require at least 5,000 seats and working floodlights."); return; }
    const upgrades: Partial<Stadium> = {
      ...draft,
      ...(newStadiumMode ? { name: draft.name.trim() || `${club.city} Stadium`, groundSite: newStadiumSiteSide! } : {}),
      tiers: Math.max(...Object.values(draft.standTiers)), boxes: Object.values(draft.executiveBoxesBySide).reduce((sum, value) => sum + value, 0), corners: Object.values(draft.cornerStands).every(Boolean), capacity,
      carPark: draft.carParkLevel > 0, superstore: draft.superstoreLevel > 0, restaurant: draft.restaurantLevel > 0, hotel: draft.hotelLevel > 0,
    };
    const name = newStadiumMode ? `New stadium · ${draft.name.trim() || club.city}` : draft.pitchCondition === 100 && (stadium.pitchCondition ?? 82) < 100 ? "Pitch relay and grounds renewal" : `Stadium redevelopment · ${club.name}`;
    const next = startStadiumProject(career, name, cost, duration, upgrades);
    if (next === career) setMessage(club.boardTrust < 35 ? "The board needs at least 35% confidence to approve the plan." : `The club needs more cash reserves to finance this £${cost.toLocaleString("en-GB")} project.`);
    else {
      if (newStadiumMode) newGroundProjectSubmittedRef.current = true;
      setCareer(next);
      setMessage(newStadiumMode ? "The board approved the new ground. Your current stadium remains in use until it opens." : "The board approved the project. Matchday progress will continue into future seasons.");
    }
  };

  const renderFacilityEntries = (group: "commercial" | "development", area: "transport" | "commercial" | "development") => LEVEL_FACILITIES.filter((item) => {
    if (item.group !== group) return false;
    const transportItem = item.key === "carParkLevel" || item.key === "transportHubLevel" || item.key === "siteRoadLevel";
    return area === "development" ? group === "development" : area === "transport" ? transportItem : group === "commercial" && !transportItem;
  }).map(({ key, asset, name, detail, unitCost, icon: Icon }) => {
    const level = Number(draft[key] ?? 0);
    const yieldNext = level >= 3 ? 0 : estimateStadiumCommercialIncome({ ...draft, [key]: level + 1 }, club.reputation) - estimateStadiumCommercialIncome(draft, club.reputation);
    const layout = asset ? draft.facilityPlan[asset] : null;
    const editorOpen = Boolean(asset && selectedFacility === asset);
    return <article className="facility-level-entry" key={key}>
      <div className="facility-level-row">
        <span className="facility-icon"><Icon size={17} /></span>
        {asset && <span className={`facility-visual facility-photo facility-photo-${key}`} role="img" aria-label={`${name} visual example`}><span>{level > 0 ? `BUILT · LEVEL ${level}` : "DESIGN EXAMPLE"}</span></span>}
        {!asset && <span className="facility-road-visual" aria-hidden="true"><MapPinned size={22} /><i /></span>}
        <span className="facility-level-copy"><strong>{name}</strong><small>{detail}</small>{asset && <button type="button" className="facility-config-toggle" aria-expanded={editorOpen} onClick={() => setSelectedFacility(editorOpen ? null : asset)}>{editorOpen ? "Close design and site plan" : "Design & place"}</button>}</span>
        <div className="stepper"><button aria-label={`Reduce ${name}`} disabled={level <= 0} onClick={() => change(key, (level - 1) as Draft[typeof key])}>−</button><span>Lv {level}</span><button aria-label={`Preview or upgrade ${name}`} disabled={level >= 3} onClick={() => change(key, (level + 1) as Draft[typeof key])}>+</button></div>
        <small className="facility-unit-cost">{level >= 3 ? "MAX" : <>{MONEY(unitCost * (layout ? facilityBuildFactor(layout) : 1))}<br />{group === "development" ? "per upgrade" : asset ? `+${MONEY(yieldNext)}/MD` : "per level"}</>}</small>
      </div>
      {asset && editorOpen && layout && <div className="facility-layout-editor">
        <div className="facility-layout-heading"><span><small>LIVE 3D CAMPUS PREVIEW</small><strong>{FACILITY_DESIGNS[asset].label} · {layout.size}</strong></span><span>{level ? "Preview appears on the campus" : "Stage the first build to preview"}</span></div>
        <label className="facility-style-control">Architectural style<select className="field-select" value={layout.style} onChange={(event) => updateFacilityLayout(asset, "style", event.target.value)}>{FACILITY_DESIGNS[asset].styles.map((style) => <option key={style}>{style}</option>)}</select></label>
        <div className="facility-size-grid" role="group" aria-label={`${FACILITY_DESIGNS[asset].label} size`}>
          {FACILITY_SIZES.map((size) => <button type="button" key={size} className={`facility-size-choice ${layout.size === size ? "selected" : ""}`} aria-pressed={layout.size === size} onClick={() => updateFacilityLayout(asset, "size", size)}><FacilitySizePhoto asset={asset} size={size} /><strong>{size}</strong><small>{FACILITY_SIZE_CAPTION[size]}</small></button>)}
        </div>
        <label className="facility-location-control">Campus district<select className="field-select" value={layout.location} onChange={(event) => updateFacilityLayout(asset, "location", event.target.value as FacilityLayout["location"])}>{FACILITY_LOCATIONS.map((location) => <option value={location.id} key={location.id}>{location.label}</option>)}</select></label>
        <div className="facility-placement-actions"><span>{layout.position ? `Campus plot · ${Math.round(layout.position.x)}, ${Math.round(layout.position.z)}` : `Suggested plot · ${FACILITY_LOCATIONS.find((location) => location.id === layout.location)?.label}`}</span><button type="button" className={`button button-small ${placementFacility === asset ? "button-primary" : "button-secondary"}`} disabled={Boolean(placementDecision)} onClick={() => startFacilityPlacement(asset, key, level, layout.position)}>{placementFacility === asset ? "Cancel placement" : level > 0 ? "Move on campus" : "Place preview"}</button></div>
        <p>Click an open plot on the expanded campus. Confirm or undo the location before sending the full project to the board.</p>
      </div>}
    </article>;
  });

  const tiers = draft.standTiers;
  const colors = club.colors;
  const roofSelection = SIDES.every((side) => draft.standRoofs[side.id] === draft.standRoofs.north) ? draft.standRoofs.north : "Mixed roofs";
  const investInProgram = (facility: (typeof PROGRAM_FACILITIES)[number]["key"]) => {
    const currentClub = getClub(career);
    const price = getClubFacilityUpgradeCost(currentClub[facility], facility);
    const next = upgradeClubFacility(career, facility);
    if (next === career) setMessage(`The club needs ${MONEY(price)} available for this next level.`);
    else {
      setCareer(next);
      setMessage(`${PROGRAM_FACILITIES.find((item) => item.key === facility)?.name} improved to level ${getClub(next)[facility]}.`);
    }
  };
  const goToUpgrade = (toolId: (typeof UPGRADE_TOOLS)[number]["id"]) => setActiveUpgradeTool((current) => current === toolId ? null : toolId);
  return <div className="club-facilities-screen">
    <div className="section-heading facilities-heading"><div><p className="eyebrow">GROUND · CAMPUS · DEVELOPMENT</p><h1>Club Facilities</h1><p className="muted section-detail">Design the ground and the club campus. Preview every project before it reaches the board.</p></div><div className="venue-league-check"><BadgeCheck size={16} /><span>LEAGUE REQUIREMENTS</span><small>5,000 capacity · floodlights</small></div></div>
    <div className={`stadium-layout stadium-layout-rich ${activeUpgradeTool === null ? "stadium-controls-collapsed" : ""}`}>
      <section className={`stadium-preview-panel ${newStadiumMode ? "is-new-stadium" : ""}`}><div className="stadium-preview-header"><div><p className="eyebrow">{newStadiumMode ? "NEW STADIUM · EMPTY SITE" : "LIVE ARCHITECTURAL PREVIEW"}</p><h2>{newStadiumMode ? draft.name : stadium.name}</h2><span>{newStadiumMode ? newStadiumSiteSide ? `${club.city} · ${newStadiumSiteSide} vacant development plot` : `${club.city} · choose an empty plot` : `${club.city} · ${club.country} · Opened ${stadium.openedYear ?? "—"}`}</span></div><div className="capacity-chip"><small>PROJECTED CAPACITY</small><strong>{capacity.toLocaleString("en-GB")}</strong></div></div>
        <div className="stadium-canvas rich-stadium-canvas">{<div className="stadium-external-zoom" role="group" aria-label="Stadium zoom"><button type="button" aria-label="Zoom out" onClick={() => setZoomCommand(v => ({ direction: "out", sequence: (v?.sequence ?? 0) + 1 }))}>−</button><span>Zoom</span><button type="button" aria-label="Zoom in" onClick={() => setZoomCommand(v => ({ direction: "in", sequence: (v?.sequence ?? 0) + 1 }))}>+</button></div>}
          {newStadiumMode ? <NewStadiumSitePreview zoomCommand={zoomCommand} site={newStadiumSiteSide} draft={draft} selectedStand={selectedStand} onSelectSite={chooseNewStadiumSite} onDesignStand={(side) => { selectStand(side); setPickerSide(side); setActiveUpgradeTool("stands"); }} /> : <>{!stadiumSceneReady && <StadiumScenePreview zoomCommand={zoomCommand} club={club} draft={draft} selectedStand={selectedStand} onSelectStand={selectStand} placementFacility={placementFacility} onPlaceFacility={placeFacility} />}<StadiumScene zoomCommand={zoomCommand} club={club} draft={draft} selectedStand={selectedStand} onSelectStand={selectStand} placementFacility={placementFacility} onPlaceFacility={placeFacility} externalFacilitiesFallback onSceneReady={setStadiumSceneReady} /></>}
        </div>
        {!newStadiumMode && <nav className="stadium-stand-quick-select" aria-label="Select a stand to upgrade">
          {SIDES.map((side) => <button type="button" key={side.id} aria-pressed={selectedStand === side.id} aria-label={`Select ${draft.standNames[side.id]} to upgrade, ${tiers[side.id]} tiers`} onClick={() => selectStand(side.id)}>
            <span>{side.label.replace(" stand", "")}</span><strong>{draft.standNames[side.id]}</strong><small>{tiers[side.id]} tier{tiers[side.id] === 1 ? "" : "s"} · Select to upgrade</small>
          </button>)}
        </nav>}
        {placementDecision && <div className="facility-placement-confirmation" role="status"><div><small>LOCATION PREVIEW · {FACILITY_DESIGNS[placementDecision.key].label.toUpperCase()}</small><strong>Keep this plot?</strong><span>Campus coordinates {Math.round(placementDecision.placed.x)}, {Math.round(placementDecision.placed.z)}. The building remains a preview until board approval.</span></div><div><button type="button" className="button button-secondary button-small" onClick={undoFacilityPlacement}>Undo move</button><button type="button" className="button button-primary button-small" onClick={confirmFacilityPlacement}>Confirm location</button></div></div>}
        <div className={`stadium-selection-bar ${selectedStand ? "has-selection" : ""}`} aria-live="polite"><div><small>{selectedStand ? "STAND SELECTED" : newStadiumMode ? "NEW GROUND DESIGN" : "STAND DESIGNER"}</small><strong>{selectedStand ? SIDES.find((side) => side.id === selectedStand)?.label : newStadiumMode ? newStadiumSiteSide ? "Select a stand around this empty site" : "Choose a vacant site to begin" : "Choose a stand to redesign"}</strong>{!selectedStand && <span>{newStadiumMode ? "This open plot is separate from the current neighborhood. Pick a site and then choose stands to design around your new pitch." : "Select a side on the stadium to open its upgrade controls."}</span>}</div>{selectedStand ? <button type="button" className="button button-primary button-small" aria-expanded={pickerSide === selectedStand} onClick={() => { setEditingStand(null); setPickerSide(pickerSide === selectedStand ? null : selectedStand); }}>{pickerSide === selectedStand ? "Close designs" : "Open stand designs"}</button> : !newStadiumMode ? <button type="button" className="button button-primary button-small" onClick={() => { const side = "north"; setSelectedStand(side); setEditingStand(null); setPickerSide(side); setActiveUpgradeTool("stands"); }}>Design a stand <Building2 size={14} /></button> : null}</div>
        <nav className="facility-summary-tabs" aria-label="Club facilities overview" role="tablist">{FACILITY_SUMMARY_TABS.map((tab) => <button type="button" role="tab" key={tab.id} id={`facility-summary-tab-${tab.id}`} aria-selected={summaryTab === tab.id} aria-controls="facility-summary-panel" className={summaryTab === tab.id ? "active" : ""} onClick={() => setSummaryTab(tab.id)}>{tab.label}</button>)}</nav>
        <div className="facility-summary-panel" role="tabpanel" id="facility-summary-panel" aria-labelledby={`facility-summary-tab-${summaryTab}`}>
          {summaryTab === "overview" && <><div><small>CAPACITY</small><strong>{capacity.toLocaleString("en-GB")}</strong></div><div><small>HOME MATCH REVENUE</small><strong>{MONEY(projectedCommercialIncome)}</strong></div><div><small>GROUND STANDARD</small><strong>{stadium.tiers} tier · {draft.pitchCondition}% pitch</strong></div><div><small>PROJECT STATUS</small><strong>{stadium.project ? `${stadium.project.weeksLeft} matchdays left` : changed ? "Blueprint in review" : "Ready for planning"}</strong></div></>}
          {summaryTab === "capacity" && <><div><small>CAPACITY</small><strong>{capacity.toLocaleString("en-GB")}</strong></div><div><small>STAND TIERS · N / E / S / W</small><strong>{tiers.north} · {tiers.east} · {tiers.south} · {tiers.west}</strong></div><div><small>EXECUTIVE BOXES</small><strong>{draft.boxes}</strong></div><div><small>SEATING</small><strong>{!draft.seats ? "Terracing" : draft.standing ? "Safe standing" : "All seated"}</strong></div></>}
          {summaryTab === "revenue" && <><div><small>CURRENT / HOME MATCH</small><strong>{MONEY(currentCommercialIncome)}</strong></div><div><small>AFTER THIS PLAN</small><strong>{MONEY(projectedCommercialIncome)}</strong></div><div><small>CHANGE / HOME MATCH</small><strong>{projectedCommercialIncome >= currentCommercialIncome ? "+" : "−"}{MONEY(Math.abs(projectedCommercialIncome - currentCommercialIncome))}</strong></div><div><small>EXECUTIVE SUITES</small><strong>{draft.boxes} · {MONEY(nextIncomePerExecutiveSuite)} each</strong></div></>}
          {summaryTab === "plan" && <><div><small>PROJECT COST</small><strong>{changed ? MONEY(cost) : "No changes"}</strong></div><div><small>CONSTRUCTION</small><strong>{changed ? `${duration} matchdays` : "—"}</strong></div><div><small>BOARD CONFIDENCE</small><strong>{club.boardTrust}% · {club.boardTrust >= 35 ? "Eligible" : "Below threshold"}</strong></div><div><small>ACTIVE PROJECT</small><strong>{stadium.project ? `${stadium.project.name} · ${stadium.project.weeksLeft} left` : "No construction"}</strong></div></>}
          {summaryTab === "facilities" && <><div><small>ACADEMY PROGRAMME</small><strong>Level {club.academyLevel} / 20</strong></div><div><small>TRAINING & DEVELOPMENT</small><strong>Level {club.trainingLevel} / 20</strong></div><div><small>SCOUTING NETWORK</small><strong>Level {club.scoutLevel} / 20</strong></div><div><small>PITCH</small><strong>{draft.pitchQuality}/5 · {draft.drainage}% drainage</strong></div></>}
          {summaryTab === "finances" && <><div><small>CLUB CASH</small><strong>{MONEY(club.balance)}</strong></div><div><small>TRANSFER BUDGET</small><strong>{MONEY(club.transferBudget)}</strong></div><div><small>WAGE BUDGET / WEEK</small><strong>{MONEY(club.wageBudget)}</strong></div><div><small>PLANNED INVESTMENT</small><strong>{changed ? MONEY(cost) : "No changes"}</strong></div></>}
        </div>
      </section>
      <section className="architect-controls" data-active-tool={activeUpgradeTool ?? "closed"}><nav className="facility-upgrade-toolbar" aria-label="Upgrade tools. Select a category again to close its panel."><span>UPGRADE</span>{UPGRADE_TOOLS.map(({ id, label, icon: Icon }) => <button type="button" key={id} className={activeUpgradeTool === id ? "active" : ""} aria-pressed={activeUpgradeTool === id} aria-expanded={activeUpgradeTool === id} onClick={() => goToUpgrade(id)}><Icon size={16} /><span>{label}</span></button>)}</nav><div className="architect-control-content"><div id="upgrade-stands" className={`panel card-pad rich-controls architect-tool-section ${activeUpgradeTool === "stands" ? "is-active" : ""}`}>
        <div className="control-card-head"><div><p className="eyebrow">STAND DESIGN LIBRARY</p><h2>Build each side of the bowl</h2><small className="stand-live-note">Choose a stand, compare designs and add tiers with the + control. The 3D ground previews every change before the project goes to the board.</small></div><Building2 size={17} /></div>
        <div className="stand-library-actions"><div><span>{changed ? "CURRENT BUILD PLAN" : "READY TO DESIGN"}</span><strong>{changed ? MONEY(cost) : "Choose a stand or add a tier"}</strong><small>{changed ? `${duration} matchdays · capacity ${capacity.toLocaleString("en-GB")}` : "Select a design below; your club's current stadium stays saved until approval."}</small></div><button type="button" className={`button ${changed ? "button-primary" : "button-secondary"} button-small`} onClick={changed ? build : () => { const side = selectedStand ?? "north"; setSelectedStand(side); setPickerSide(side); setActiveUpgradeTool("stands"); }} disabled={changed && Boolean(stadium.project)}>{stadium.project ? "Construction in progress" : changed ? "Submit build plan" : "Choose a stand"}<Building2 size={14} /></button></div>
        {changed && <div className="facility-project-comparison" aria-label="Project before and after">
          <div><small>Current Ground</small><strong>{stadium.capacity.toLocaleString("en-GB")} seats</strong></div>
          <div><small>Proposed Ground</small><strong>{capacity.toLocaleString("en-GB")} seats</strong></div>
          <div><small>Estimated Construction</small><strong>{duration} Matchdays</strong></div>
        </div>}<label className="field-label" htmlFor="rich-roof">Apply one roof to all stands</label><select id="rich-roof" className="field-select" value={roofSelection} onChange={(event) => changeEveryRoof(event.target.value as Roof)}>{roofSelection === "Mixed roofs" && <option disabled>Mixed roofs</option>}{ROOF_OPTIONS.map((roof) => <option key={roof}>{roof}</option>)}</select>
        <div className="stand-tier-list">{SIDES.map((side) => {
          const designId = draft.standDesigns[side.id];
          const design = getStandDesign(designId);
          const sideRoof = draft.standRoofs[side.id];
          const suites = draft.executiveBoxesBySide[side.id];
          const open = pickerSide === side.id;
          const detailsOpen = editingStand === side.id;
          const selected = selectedStand === side.id;
          return <article id={`stand-design-${side.id}`} className={`stand-design-card ground-stand-card ${open ? "picker-open" : ""} ${selected ? "stand-selected" : ""}`} key={side.id}>
            <div className="stand-option-main stand-editor-head">
              <button type="button" className="ground-stand-select" aria-label={`Select ${draft.standNames[side.id]} to choose a design and upgrade`} aria-pressed={selected} onClick={() => selectStand(side.id)}>
                <span className="ground-stand-select-art" aria-hidden="true"><StandProfileArt designId={designId} tiers={tiers[side.id]} color={draft.standSeatColors[side.id]} className="ground-stand-select-svg" /></span>
                <span className="ground-stand-select-copy"><span>{side.label}</span><strong>{draft.standNames[side.id]}</strong><small>{design.name} · {tiers[side.id]} tier{tiers[side.id] === 1 ? "" : "s"}</small>{selected && <small>{sideRoof}</small>}</span>
              </button>
              {selected && <div className="stand-editor-actions">
                <div className="stand-editor-action-label">Stand height</div>
                <div className="stepper stand-tier-stepper"><button type="button" aria-label={`Reduce ${side.label} tier`} disabled={tiers[side.id] <= 1} onClick={() => updateSideTier(side.id, -1)}>−</button><span aria-live="polite">Tier {tiers[side.id]} of 4</span><button type="button" className="stand-add-tier" aria-label={`Add a tier to the ${side.label}`} disabled={tiers[side.id] >= 4} onClick={() => updateSideTier(side.id, 1)}>+ Add tier</button></div>
                <div className="stand-editor-buttons"><button type="button" className="button button-secondary button-small stand-change-button" aria-expanded={open} onClick={() => { setSelectedStand(side.id); setEditingStand(null); setPickerSide(open ? null : side.id); }}>{open ? "Close designs" : "Choose design"}</button><button type="button" className="button button-secondary button-small stand-details-button" aria-expanded={detailsOpen} onClick={() => { setSelectedStand(side.id); setPickerSide(null); setEditingStand(detailsOpen ? null : side.id); }}>{detailsOpen ? "Close details" : "Edit details"}</button></div>
              </div>}
            </div>
            {selected && <div className="stand-seat-palette" role="group" aria-label={`${side.label} seat colour`}>
              <span>Seat colour</span>
              <div>{seatColorOptions.map((option) => <button type="button" key={option.value} title={option.label} aria-label={`${option.label} seating`} aria-pressed={draft.standSeatColors[side.id].toLowerCase() === option.value.toLowerCase()} style={{ "--seat-swatch": option.value } as CSSProperties} onClick={() => updateStandSetting("standSeatColors", side.id, option.value)} />)}</div>
              <small>{seatColorOptions.find((option) => option.value.toLowerCase() === draft.standSeatColors[side.id].toLowerCase())?.label ?? "Custom colour"}</small>
            </div>}
            {detailsOpen && <section className="stand-option-adjustments stand-editor-settings" aria-label={`${side.label} structure and hospitality`}>
              <h4>Structure &amp; hospitality</h4>
              <label>Roof<select className="field-select" aria-label={`${side.label} roof`} value={sideRoof} onChange={(event) => updateStandRoof(side.id, event.target.value as Roof)}>{ROOF_OPTIONS.map((roof) => <option key={roof}>{roof}</option>)}</select><small>{sideRoof === "Open sky" ? "No roof" : `${MONEY(ROOF_COST[sideRoof])} roof specification`}</small></label>
              <div className="stand-suites-control"><span>Executive boxes <small>£18k each · revenue-ready</small></span><div className="stepper"><button type="button" aria-label={`Remove ${side.label} executive boxes`} disabled={suites <= 0} onClick={() => updateExecutiveBoxes(side.id, -1)}>−</button><b>{suites}</b><button type="button" aria-label={`Add ${side.label} executive boxes`} disabled={draft.boxes >= 192} onClick={() => updateExecutiveBoxes(side.id, 1)}>+</button></div></div>
            </section>}
            {detailsOpen && <section className="stand-option-adjustments stand-finish-grid stand-editor-settings" aria-label={`${side.label} finishes`}>
              <h4>Stand identity &amp; finishes</h4>
              <label>Stand name<input className="field-input" aria-label={`${side.label} name`} maxLength={26} value={draft.standNames[side.id]} onChange={(event) => updateStandSetting("standNames", side.id, event.target.value)} /></label>
              <label>Exterior<select className="field-select" aria-label={`${side.label} exterior`} value={draft.standFacades[side.id]} onChange={(event) => updateStandSetting("standFacades", side.id, event.target.value as StandFacades[StandSide])}>{STAND_FACADES.map((facade) => <option key={facade}>{facade}</option>)}</select></label>
              <label>Built-in frontage<select className="field-select" aria-label={`${side.label} frontage`} value={draft.standFrontages[side.id]} onChange={(event) => updateStandSetting("standFrontages", side.id, event.target.value as StandFrontages[StandSide])}>{STAND_FRONTAGES.map((frontage) => <option key={frontage}>{frontage}</option>)}</select></label>
              <label className="stand-seat-colour-setting"><span>Seat colour <i aria-hidden="true" style={{ backgroundColor: draft.standSeatColors[side.id] }} /></span><select className="field-select" aria-label={`${side.label} seating colour`} value={draft.standSeatColors[side.id]} onChange={(event) => updateStandSetting("standSeatColors", side.id, event.target.value)}>{seatColorOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
            </section>}
            {open && <div className="stand-design-gallery">
              <div className="stand-gallery-heading"><strong>Design the {side.label}</strong><span>Choose a structure to preview · every change updates the stadium before you submit it for approval</span></div>
              <div className="stand-gallery-grid">{STAND_DESIGN_OPTIONS.filter((option) => option.id !== "matched-bowl-corner").map((option) => {
                const active = designId === option.id;
                return <button type="button" className={`stand-gallery-option ${active ? "selected" : ""}`} key={option.id} aria-pressed={active} onClick={() => chooseStandDesign(side.id, option.id)}>
                  <StandGalleryPhoto designId={option.id} tiers={option.preferredTiers} color={draft.standSeatColors[side.id]} />
                  <span className="stand-gallery-copy"><strong>{option.name}</strong><small>{option.detail}</small><b>{active ? `${tiers[side.id]} tier${tiers[side.id] === 1 ? "" : "s"} · Live preview` : `${option.preferredTiers} tier${option.preferredTiers === 1 ? "" : "s"} · From ${MONEY(getStandBuildCost(option.id, option.preferredTiers, stadium.capacity))}`}</b></span>
                  {active && <Check className="stand-gallery-check" size={14} />}
                </button>;
              })}</div>
              <small className="stand-preview-reminder">Selecting a design changes its structure and default tiers on the live model. You can adjust tiers, roof and finishes before board approval.</small>
            </div>}
          </article>;
        })}</div>
        <div className="corner-grid"><span className="eyebrow">CORNER STANDS · £265K EACH</span><div>{CORNERS.map((corner) => <article className={`corner-design-card ${draft.cornerStands[corner.id] ? "is-connected" : ""}`} key={corner.id}><button type="button" className={`facility-check ${draft.cornerStands[corner.id] ? "checked" : ""}`} onClick={() => toggleCorner(corner.id)}><CornerBlueprint connected={draft.cornerStands[corner.id]} color={club.colors[0]} /><span><strong>{corner.label}</strong><small>{draft.cornerStands[corner.id] ? "Connected to both stands" : "Add a stand between both sides"}</small></span><span className="check-box">{draft.cornerStands[corner.id] && <Check size={12} />}</span></button><label className="corner-style-field"><span>Corner design</span><select className="field-select" value={draft.cornerStandDesigns[corner.id]} disabled={!draft.cornerStands[corner.id]} onChange={(event) => updateCornerDesign(corner.id, event.target.value as StandDesignId)}>{CORNER_STAND_DESIGN_OPTIONS.map((design) => <option key={design.id} value={design.id}>{design.id === "curved-corner" ? "Curved bowl link" : design.id === "asymmetric-galleria" ? "Glazed corner" : design.id === "sweeping-bowl" ? "Sweeping bowl link" : design.name}</option>)}</select></label></article>)}</div></div>
        <div className="control-duo"><label className="field-label">Seating format<select className="field-select" value={!draft.seats ? "terrace" : draft.standing ? "rail" : "seated"} onChange={(event) => { const choice = event.target.value; change("seats", choice !== "terrace"); change("standing", choice !== "seated"); }}><option value="seated">All-seater bowl</option><option value="rail">Safe-standing rail seats</option><option value="terrace">Open terrace</option></select></label><label className="field-label">Floodlight level<div className="stepper"><button aria-label="Lower floodlight level" disabled={draft.floodlights <= 0} onClick={() => change("floodlights", Math.max(0, draft.floodlights - 1))}>−</button><span>{draft.floodlights} / 4</span><button aria-label="Raise floodlight level" disabled={draft.floodlights >= 4} onClick={() => change("floodlights", Math.min(4, draft.floodlights + 1))}>+</button></div></label></div>
        <p className="stand-box-income-note">{draft.boxes} executive boxes · about {MONEY(nextIncomePerExecutiveSuite)} per suite at each home match. Choose the stand where they belong above.</p>
      </div>
      <div id="upgrade-pitch" className={`panel card-pad rich-controls architect-tool-section ${activeUpgradeTool === "pitch" ? "is-active" : ""}`}><div className="control-card-head"><div><p className="eyebrow">PITCH & MAINTENANCE</p><h2>Keep the surface match-ready</h2></div><Wrench size={17} /></div>
        <label className="field-label">Playing surface<select className="field-select" value={draft.pitchSurface} onChange={(event) => change("pitchSurface", event.target.value as Draft["pitchSurface"])}><option>Natural grass</option><option>Hybrid 5G</option></select></label>
        <label className="field-label">Pitch quality<select className="field-select" value={draft.pitchQuality} onChange={(event) => change("pitchQuality", Number(event.target.value))}>{[1, 2, 3, 4, 5].map((level) => <option key={level} value={level}>{level} · {level < 3 ? "Needs work" : level === 3 ? "Reliable" : "Premier"}</option>)}</select></label>
        <label className="field-label">Drainage<select className="field-select" value={draft.drainage} onChange={(event) => change("drainage", Number(event.target.value))}>{[20, 40, 55, 60, 80, 100].map((level) => <option key={level} value={level}>{level}% capacity</option>)}</select></label>
        <label className="facility-check checked"><input type="checkbox" checked={draft.underfloorHeating} onChange={(event) => change("underfloorHeating", event.target.checked)} /><span><strong>Underfloor heating</strong><small>Protect the pitch during cold weather</small></span></label>
        <div className="pitch-relay-row"><span><strong>Current condition</strong><small>{draft.pitchCondition}% · Relay restores the playing surface</small></span><button className="button button-secondary button-small" disabled={draft.pitchCondition >= 100} onClick={() => change("pitchCondition", 100)}>Relay pitch</button></div>
      </div>
      <div id="upgrade-youth" className={`panel card-pad rich-controls architect-tool-section ${activeUpgradeTool === "youth" ? "is-active" : ""}`}><div className="control-card-head"><div><p className="eyebrow">YOUTH TEAM & FACILITIES</p><h2>Build the player pathway</h2><small className="stand-live-note">Programme investment is tracked over 20 levels. Campus buildings and pitches are previewed on the model and enter construction after board approval.</small></div><GraduationCap size={17} /></div>
        <div className="program-facility-list">{PROGRAM_FACILITIES.map(({ key, name, detail, icon: Icon }) => {
          const level = club[key];
          const price = getClubFacilityUpgradeCost(level, key);
          return <article className="program-facility-row" key={key}><span className="facility-icon"><Icon size={17} /></span><div className="program-facility-copy"><strong>{name}</strong><small>{detail}</small><span className="facility-level-track" role="progressbar" aria-label={`${name} level`} aria-valuemin={0} aria-valuemax={20} aria-valuenow={level}><i style={{ width: `${Math.min(100, level / 20 * 100)}%` }} /></span></div><div className="facility-level"><strong>{level}<small> / 20</small></strong><small>LEVEL</small></div><button type="button" className="facility-upgrade" disabled={level >= 20} onClick={() => investInProgram(key)}>{level >= 20 ? "MAX LEVEL" : `Improve · ${MONEY(price)}`}</button></article>;
        })}</div>
        <div className="facility-group-heading development-group-heading"><span><strong>Campus buildings & pitches</strong><small>Choose a style and site; projects use the same board approval and construction budget.</small></span><span>BUILDINGS · SIZE · SITE</span></div>
        <div className="facility-level-list">{renderFacilityEntries("development", "development")}</div>
      </div>
      <div id="upgrade-land" className={`panel card-pad rich-controls architect-tool-section ${activeUpgradeTool === "land" ? "is-active" : ""}`}><div className="control-card-head"><div><p className="eyebrow">LAND · REGENERATION · DEVELOPMENT</p><h2>Acquire vacant plots</h2><small className="stand-live-note">Plots are reserved beyond the existing neighborhood. No homes, businesses, stations or current club buildings are demolished.</small></div><Building2 size={17} /></div><div className="site-land-location"><MapPinned size={14} /><span>{draft.siteSetting ?? "Suburban campus"} · {club.city}</span><small>Plot boundaries avoid the local streets, buildings and water; access works stay outside existing housing.</small></div><div className="new-stadium-plan-card"><div><span>NEW GROUND OPTION</span><strong>{newStadiumMode ? "Designing a new stadium" : "Build a new stadium"}</strong><small>{newStadiumMode ? "Design a full-size ground on its own blank plot. The current stadium stays open while construction is under way." : "Begin on a surveyed, empty greenfield site. Existing houses, roads and buildings remain untouched."}</small></div><button type="button" className={`button button-small ${newStadiumMode ? "button-secondary" : "button-primary"}`} disabled={Boolean(stadium.project)} onClick={newStadiumMode ? returnToCurrentStadium : startNewStadiumDesign}>{newStadiumMode ? "Return to current ground" : "Start new stadium design"}</button></div>{newStadiumMode && <div className="new-stadium-name-field"><label htmlFor="new-stadium-name">Name the new ground</label><input id="new-stadium-name" className="field-input" value={draft.name} maxLength={42} onChange={(event) => change("name", event.target.value)} placeholder={`${club.city} Stadium`} /><small>Choose the empty site in the preview before you send the plan to the board.</small></div>}<div className="site-land-grid">{STADIUM_LAND_SIDES.map((side) => {
        const owned = stadium.acquiredLand?.includes(side.id) ?? false;
        const planned = draft.acquiredLand?.includes(side.id) ?? false;
        const price = siteParcelAcquisitionCost(stadium.siteSetting, side.id, stadium.capacity);
        const selectedForNewGround = newStadiumMode && newStadiumSiteSide === side.id;
        return <article className={`site-land-card ${owned ? "owned" : planned ? "planned" : ""} ${selectedForNewGround ? "new-ground-selected" : ""}`} key={side.id}><div className={`site-parcel-art site-parcel-${side.id} ${owned || planned ? "site-parcel-reserved" : ""}`} aria-hidden="true"><span /><i /></div><div className="site-land-copy"><span className="site-land-district">{side.district}</span><strong>{side.label} vacant plot</strong><small>{owned ? "Owned empty site · ready for club development" : planned ? stadium.project ? "Vacant site purchase is under way · no buildings are removed" : "Empty site preview · existing neighborhood stays untouched" : "Undeveloped land beyond the occupied streets"}</small><b>{selectedForNewGround ? "NEW STADIUM SITE" : owned ? "OWNED · VACANT" : planned ? stadium.project ? "IN CONSTRUCTION" : `PROPOSED · ${MONEY(price)}` : MONEY(price)}</b></div><button type="button" className={`button button-small ${planned || selectedForNewGround ? "button-secondary" : "button-primary"}`} disabled={Boolean(stadium.project) || (!newStadiumMode && owned)} aria-pressed={newStadiumMode ? selectedForNewGround : planned || owned} onClick={() => toggleLandAcquisition(side.id)}>{newStadiumMode ? selectedForNewGround ? "Selected site" : "Choose this site" : owned ? "Owned" : planned ? stadium.project ? "In construction" : "Undo purchase" : "Acquire vacant plot"}</button></article>;
      })}</div><p className="site-land-note">New plots are separate, empty sites reserved for future club facilities or a stadium build. Existing homes, businesses and transport links remain untouched.</p></div>
      <div id="upgrade-transport" className={`panel card-pad rich-controls architect-tool-section ${activeUpgradeTool === "transport" ? "is-active" : ""}`}><div className="control-card-head"><div><p className="eyebrow">TRANSPORT</p><h2>Connect the ground</h2><small className="stand-live-note">Place parking, road links and rail or coach access around the stadium. Choose the scale and see its cost before approval.</small></div><MapPinned size={17} /></div><div className="facility-level-list">{renderFacilityEntries("commercial", "transport")}</div></div>
      <div id="upgrade-commercial" className={`panel card-pad rich-controls architect-tool-section ${activeUpgradeTool === "commercial" ? "is-active" : ""}`}><div className="control-card-head"><div><p className="eyebrow">COMMERCIAL & OPERATIONS</p><h2>Build matchday income</h2><small className="stand-live-note">Add superstores, restaurants, hotels and other club operations. The preview, cost and estimated home-match income update with your plan.</small></div><Store size={17} /></div><div className="facility-level-list">{renderFacilityEntries("commercial", "commercial")}</div></div>
      <div className="approval-card rich-approval"><div className="approval-row"><span>Estimated project cost</span><strong>{changed ? MONEY(cost) : "No changes"}</strong></div><div className="approval-row"><span>Construction time</span><strong>{changed ? `${duration} matchdays` : "—"}</strong></div><div className="approval-row"><span>Board approval</span><strong className={club.boardTrust >= 35 ? "approval-yes" : "approval-no"}>{club.boardTrust >= 35 ? `${club.boardTrust}% · Eligible` : `${club.boardTrust}% · Need 35%`}</strong></div>
        {stadium.project && <div className="construction-progress"><div className="construction-label"><span><Wrench size={14} /> {stadium.project.name}</span><strong>{stadium.project.weeksLeft} matchdays left</strong></div><div className="progress-track"><span style={{ width: `${Math.max(4, 100 - stadium.project.weeksLeft / Math.max(duration, 1) * 100)}%` }} /></div><small>Work continues over season breaks until the project is complete.</small></div>}
        {message && <p className="approval-message" role="status">{message}</p>}<button className="button button-primary button-wide" onClick={build} disabled={!changed || Boolean(stadium.project)}>{stadium.project ? "Construction in progress" : changed ? "Submit plan for board approval" : "Blueprint up to date"}<Building2 size={15} /></button>
      </div></div></section>
    </div>
  </div>;
}
