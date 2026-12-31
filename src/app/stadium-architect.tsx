"use client";
import { getGroundSignature } from "@/lib/ground-signature";
import { getStadiumFamilyPlan, identifyStadiumFamily, STADIUM_FAMILIES, STADIUM_FAMILY_DESCRIPTIONS } from "@/lib/stadium-architecture-plan";

import { getConstructionTimeline } from "@/lib/construction-timeline";
import { leagueDefinition } from "@/lib/league-pyramid";
import { type CSSProperties, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Activity, BadgeCheck, Building2, Check, Clock3, Dumbbell, GraduationCap, HeartPulse, Lightbulb, MapPinned, Search, Store, Trophy, Wrench } from "lucide-react";
import { estimateStadiumCommercialIncome, getStadiumTrading, getClub, getClubFacilityUpgradeCost, getOwnerReserve, getOwnerClubPolicy, hasNewStadiumApproval, purchaseStadiumLand, startStadiumProject, upgradeClubFacility } from "@/lib/game";
import { CORNER_STAND_DESIGN_OPTIONS, STAND_DESIGN_OPTIONS, STAND_FACADES, STAND_FRONTAGES, STAND_STRUCTURES, defaultExecutiveBoxes, defaultStandDesigns, defaultStandFacades, defaultStandFrontages, defaultStandNames, defaultStandRoofs, defaultStandSeatColors, getStandBuildCost, getStandDesign, getStandMaxTiers, getStandTierChangeCost, standCapacityFactor } from "@/lib/stadium-designs";
import { FACILITY_DESIGNS, FACILITY_LOCATIONS, FACILITY_SIZES, defaultFacilityPlan, facilityBuildFactor, facilityLayoutChangeCost, facilitySizeFactor, findStadiumParcelPosition, getStadiumSiteDimensions, getFacilityFootprint, defaultFacilityPosition, validateStadiumFacilityPlots, normalizeFacilityPlan, siteParcelAcquisitionCost, STADIUM_LAND_SIDES } from "@/lib/stadium-facilities";
import type { FacilityLayout, FacilitySize, StadiumFacilityKey, StadiumFacilityPlan, StadiumLandSide } from "@/lib/stadium-facilities";
import type { Career, CornerSide, CornerStands, CornerStandDesigns, Roof, StandDesignId, StandDesigns, StandFacades, StandFrontages, StandNames, StandRoofs, StandSeatColors, ExecutiveBoxesBySide, StandSide, StandTiers, Stadium } from "@/lib/game";
import StadiumScenePreview from "./stadium-scene-preview";
import ClubGroundArtwork from "./club-ground-artwork";
import NewGroundPlan from "./new-ground-plan";
import StadiumWorkSchedule from "./stadium-work-schedule";
import { StadiumSceneBoundary, useStadiumPlanView } from "./stadium-scene-boundary";
import { emptyGroundLayout, groundIsBuildable, GROUND_SIDES } from "@/lib/new-stadium-layout";
import { assessMatchdayConditions, constructionSeatClosures, matchdayCapacity } from "@/lib/stadium-operations";
import { estimateMatchdayGate, getCalendarDate, getNextFixture } from "@/lib/game";
import { estimateMainStandRoofCoverage, getPitchInspection } from "@/lib/stadium-inspection";
import { getCampusAccessPlan } from "@/lib/stadium-access";
import { forecastStadiumAtDate } from "@/lib/stadium-construction-forecast";
import { getConstructionFunding } from "@/lib/stadium-finance";
import { allocateGroundTarget, getStandCapacities, MAX_STAND_CAPACITY, projectedGroundCapacity, quoteStandStructure, resizeStandCapacities, stadiumSeatExpansionCost, type StandCapacities } from "@/lib/stadium-design-impact";
const NewGroundScene = dynamic(() => import("./new-ground-scene"), { ssr: false, loading: () => <div className="new-ground-loading">Loading 3D site…</div> });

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
  { id: "inspection", label: "Ground inspection" },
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
  { key: "groundskeepingLevel", name: "Grounds team", detail: "Faster recovery between matches and a higher maintained pitch standard", unitCost: 275_000, icon: Wrench, group: "commercial" },
  { key: "trainingCentreLevel", asset: "trainingGround", name: "First-team training centre", detail: "Gym, recovery suites and performance analysis", unitCost: 1_100_000, icon: Dumbbell, group: "development" },
  { key: "trainingPitchesLevel", asset: "trainingPitches", name: "Training pitches", detail: "Build grass, hybrid or all-weather practice fields", unitCost: 780_000, icon: Activity, group: "development" },
  { key: "academyCampusLevel", asset: "academy", name: "Academy campus", detail: "Classrooms, coaching rooms and youth changing", unitCost: 920_000, icon: GraduationCap, group: "development" },
  { key: "medicalCentreLevel", asset: "medicalCentre", name: "Medical centre", detail: "Sports medicine and rehabilitation suites improve condition recovery", unitCost: 1_250_000, icon: HeartPulse, group: "development" },
  { key: "youthStadiumLevel", asset: "youthStadium", name: "Youth stadium", detail: "A dedicated ground for academy fixtures", unitCost: 1_250_000, icon: Trophy, group: "development" },
];

type Props = { career: Career; setCareer: (career: Career) => void; onBoardRequests?: () => void };
export type Draft = Stadium & { standTiers: StandTiers; standDesigns: StandDesigns; standFacades: StandFacades; standFrontages: StandFrontages; standSeatColors: StandSeatColors; standNames: StandNames; standRoofs: StandRoofs; executiveBoxesBySide: ExecutiveBoxesBySide; cornerStands: CornerStands; cornerStandDesigns: CornerStandDesigns; facilityPlan: StadiumFacilityPlan; underfloorHeating: boolean; pitchSurface: "Natural grass" | "Hybrid 5G"; pitchCondition: number; carParkLevel: number; superstoreLevel: number; restaurantLevel: number; hotelLevel: number; fanZoneLevel: number; museumLevel: number; transportHubLevel: number; siteRoadLevel: number; trainingCentreLevel: number; trainingPitchesLevel: number; academyCampusLevel: number; medicalCentreLevel: number; youthStadiumLevel: number; concourseLevel: number; scoreboardLevel: number; ledBoardsLevel: number; securityLevel: number; groundskeepingLevel: number };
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
    medicalCentreLevel: stadium.medicalCentreLevel ?? 0,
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
    groundLayout: emptyGroundLayout(),
    capacity: 12_000,
    standCapacities: undefined,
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
    trainingCentreLevel: 0, trainingPitchesLevel: 0, academyCampusLevel: 0, medicalCentreLevel: 0, youthStadiumLevel: 0,
    siteRoadLevel: 0, concourseLevel: 1, scoreboardLevel: 1, ledBoardsLevel: 0,
    securityLevel: 1, groundskeepingLevel: 1,
    project: null,
  }, clubColor, clubId);
}

function StandProfileArt({ designId, tiers, color, className }: { designId: StandDesignId; tiers: number; color: string; className?: string }) {
  const design = getStandDesign(designId);
  const uniqueId = useId().replaceAll(":", "");
  const structure = STAND_STRUCTURES[design.profile];
  const levels = Math.max(1, Math.min(getStandMaxTiers(designId), tiers));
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
  const glazed = design.profile === "glass" || design.profile === "hospitality" || design.profile === "asymmetric" || design.profile === "sweeping-canopy";
  const brick = design.profile === "heritage" || design.profile === "brick-pavilion" || design.profile === "urban-grandstand";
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
    {design.profile === "metal-shroud" && <g stroke="#c7d0ce" strokeWidth="1" opacity=".9">
      {Array.from({ length: 18 }, (_, i) => <path key={i} d={`M${left + i * width / 18} 78 l2 6`} />)}
      <path d={`M${left} 81 H${right} M${left} 83 H${right}`} />
    </g>}
    {design.profile === "cable-ring" && <g stroke="#e3d8ab" strokeWidth="1.2" fill="none">
      {[-.32, 0, .32].map((t) => <path key={t} d={`M${100 + t * width - 10} ${roofHigh + 2} L${100 + t * width} ${roofHigh - 8} L${100 + t * width + 10} ${roofHigh + 2}`} />)}
    </g>}
    {design.profile === "hospitality" && <g><path d={`M${left + 9} ${baseY - 13} H${right - 9} V${baseY - 7} H${left + 9}Z`} fill="#314d46" stroke="#d9bd78" strokeWidth="1" />{Array.from({ length: 7 }, (_, index) => <rect key={index} x={left + 13 + index * (width - 32) / 7} y={baseY - 12} width="4" height="4" fill="#b9d4c7" />)}</g>}
    {standing && Array.from({ length: Math.min(4, levels) }, (_, index) => <path key={index} d={`M${left + 7 + index * 2} ${baseY - 4 - index * height / levels} H${right - 7 - index * 2}`} stroke="#e0bd65" strokeWidth="1.2" />)}
    {modular && <g stroke="#e4e5d5" strokeWidth="1.25" fill="none">{[-1, 0, 1].map((bay) => <path key={bay} d={`M${100 + bay * width * .27} ${baseY} V${topY + 4} M${91 + bay * width * .27} ${baseY - 2} H${109 + bay * width * .27}`} />)}</g>}
    {roofed && <path d={design.profile === "bowl" || design.profile === "crescent" || design.profile === "sweeping-canopy" || design.profile === "cable-ring" || design.profile === "terraced-amphitheatre" ? `M${left - 12} ${roofHigh + 5} Q100 ${roofHigh - 12} ${right + 12} ${roofHigh + 5}` : `M${left - (structure.overhang / 2)} ${roofHigh + (design.profile === "asymmetric" ? 7 : 3)} L${right + structure.overhang / 2} ${roofHigh - (design.profile === "asymmetric" ? 6 : 1)}`} fill="none" stroke={design.profile === "glass" ? "#d6e6da" : "#d4d6c5"} strokeWidth={design.profile === "ribbon" || design.profile === "metal-shroud" || giant ? 4 : 3} strokeLinecap="round" />}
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
  // The photo sheets cover the original designs. New profiles use their own
  // structural drawing so the preview reflects the selected stand.
  if (index >= 12 || design.profile === "giant-end") return <span className="stand-gallery-art">
    <StandProfileArt designId={designId} tiers={tiers} color={color} className="stand-blueprint" />
  </span>;
  const atlasIndex = index % 12;
  const cell = atlasIndex % 6;
  const column = cell % 3;
  const row = Math.floor(cell / 3);
  const image = atlasIndex < 6 ? "/stadium-stand-options.png" : "/stadium-stand-options-2.png";
  return <span className="stand-gallery-art" role="img" aria-label={`${design.name}, ${tiers} tier${tiers === 1 ? "" : "s"} example`} style={{ backgroundImage: `linear-gradient(0deg,#08120fe8,transparent 65%),url("${image}")`, backgroundSize: "100% 100%,300% 200%", backgroundPosition: `center,${column * 50}% ${row * 100}%` }}><span className="stand-photo-tier">{tiers} TIER{tiers === 1 ? "" : "S"}</span><span className="stand-photo-seat"><i style={{ backgroundColor: color }} />SEAT FINISH</span></span>;
}

const FACILITY_PHOTO_CELLS: Record<StadiumFacilityKey, [number, number]> = {
  carPark: [1, 0], superstore: [0, 0], restaurant: [2, 0], hotel: [0, 1], fanZone: [2, 1], museum: [1, 1], transportHub: [1, 0],
  trainingGround: [0, 0], trainingPitches: [2, 1], academy: [0, 1], youthStadium: [2, 1], medicalCentre: [0, 1],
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

export default function StadiumArchitect({ career, setCareer, onBoardRequests }: Props) {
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
  const [draft, setDraft] = useState<Draft>(() => { const current = club.stadium; return makeDraft({ ...current, ...(current.project?.upgrades ?? {}) }, club.colors[0], club.id); });
  const [familyChoice, setFamilyChoice] = useState("Silver arena");
  const [beforeFamily, setBeforeFamily] = useState<Draft | null>(null);
  const [stadiumSceneReady, setStadiumSceneReady] = useState(false);
  const preferPlan = useStadiumPlanView();
  const [mobile3d, setMobile3d] = useState(false);
  const [forcePlan, setForcePlan] = useState(false);
  const planOnly = forcePlan || (preferPlan && !mobile3d);
  const sceneWasReady = useRef(false);
  const handleSceneReady = useCallback((ready: boolean) => {
    setStadiumSceneReady(ready);
    if (!ready && sceneWasReady.current) {
      sceneWasReady.current = false;
      if (preferPlan) setMobile3d(false);
    }
    if (ready) sceneWasReady.current = true;
  }, [preferPlan]);
  const [newStadiumMode, setNewStadiumMode] = useState(false);
  const [newGroundFallback, setNewGroundFallback] = useState(false);
  const [placingNewPitch, setPlacingNewPitch] = useState(false);
  const [newStadiumSiteSide, setNewStadiumSiteSide] = useState<StadiumLandSide | null>(null);
  const newGroundProjectSubmittedRef = useRef(false);
  const [message, setMessage] = useState("");
  const [pickerSide, setPickerSide] = useState<StandSide | null>(null);
  const [selectedStand, setSelectedStand] = useState<StandSide | null>("north");
  const [capacityOverrides, setCapacityOverrides] = useState<Partial<StandCapacities>>(() => club.stadium.project?.upgrades.standCapacities ?? {});
  const [groundTarget, setGroundTarget] = useState("80000");
  const [editorLayout, setEditorLayout] = useState<"workbench" | "gallery">("workbench");
  const [editingStand, setEditingStand] = useState<StandSide | null>("north");
  const [selectedFacility, setSelectedFacility] = useState<StadiumFacilityKey | null>(null);
  const [landFacility, setLandFacility] = useState<StadiumFacilityKey>("trainingGround");
  const [landFocus, setLandFocus] = useState<{ side: StadiumLandSide | null; sequence: number } | null>(null);
  const focusLand = (side: StadiumLandSide | null) => setLandFocus(current => ({ side, sequence: (current?.sequence ?? 0) + 1 }));
  const [placementFacility, setPlacementFacility] = useState<StadiumFacilityKey | null>(null);
  const [activeUpgradeTool, setActiveUpgradeTool] = useState<(typeof UPGRADE_TOOLS)[number]["id"] | null>("stands");
  const [summaryTab, setSummaryTab] = useState<(typeof FACILITY_SUMMARY_TABS)[number]["id"]>("overview");
  const [inspectionMode, setInspectionMode] = useState<"kickoff" | "blueprint">("kickoff");
  const [placementBaseline, setPlacementBaseline] = useState<{ key: StadiumFacilityKey; levelKey: keyof Stadium; beforeLevel: number; before?: { x: number; z: number } } | null>(null);
  const [placementDecision, setPlacementDecision] = useState<{ key: StadiumFacilityKey; levelKey: keyof Stadium; beforeLevel: number; before?: { x: number; z: number }; beforeLocation?: StadiumLandSide; placed: { x: number; z: number } } | null>(null);
  const selectStand = useCallback((side: StandSide) => {
    setSelectedStand(side);
    // Open the structural controls directly for the selected stand.
    setPickerSide(null);
    setEditorLayout("workbench");
    setEditingStand(side);
    setActiveUpgradeTool("stands");
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (window.matchMedia("(min-width: 1101px)").matches) return;
      const target = document.getElementById(`stand-design-${side}`);
      if (!target) return;
      target.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
        block: "nearest", inline: "nearest",
      });
    }));
  }, []);
  useEffect(() => { if (!newStadiumMode) { setDraft(makeDraft({ ...stadium, ...(stadium.project?.upgrades ?? {}) }, club.colors[0], club.id)); setCapacityOverrides(stadium.project?.upgrades.standCapacities ?? {}); } }, [career.clubId, stadium.capacity, stadium.tiers, stadium.project?.weeksLeft, club.colors[0], club.id, newStadiumMode]);
  useEffect(() => {
    if (!newGroundProjectSubmittedRef.current || stadium.project || !stadium.groundSite) return;
    newGroundProjectSubmittedRef.current = false;
    setNewStadiumMode(false);
    setNewStadiumSiteSide(null);
    setDraft(makeDraft(stadium, club.colors[0], club.id));
    setMessage("The new ground has opened on its vacant plot. Existing homes, buildings and roads remain in place.");
  }, [stadium.project, stadium.groundSite, club.colors, club.id]);

  const standSeats = useMemo(() => {
    const designs = stadium.standDesigns ?? defaultStandDesigns(stadium.architecture, club.id);
    const oldTiers = stadium.standTiers ?? { north: stadium.tiers, east: stadium.tiers, south: stadium.tiers, west: stadium.tiers };
    const base = newStadiumMode ? getStandCapacities({ ...stadium, capacity: 12000, tiers: 1, standTiers: undefined, standCapacities: undefined, corners: false, cornerStands: undefined }, designs) : getStandCapacities(stadium, designs);
    const sizes = resizeStandCapacities(base, newStadiumMode ? { north: 1, east: 1, south: 1, west: 1 } : oldTiers, draft.standTiers, designs, draft.standDesigns);
    return { ...sizes, ...capacityOverrides };
  }, [stadium, club.id, newStadiumMode, draft.standTiers, draft.standDesigns, capacityOverrides]);
  const capacity = useMemo(() => projectedGroundCapacity(stadium, { ...draft, standCapacities: standSeats }, stadium.standDesigns ?? defaultStandDesigns(stadium.architecture, club.id), newStadiumMode ? SIDES.filter(side => draft.groundLayout?.stands[side.id]).map(side => side.id) : undefined), [stadium, draft, club.id, newStadiumMode, standSeats]);
  const sizedPlan = Boolean(stadium.standCapacities || newStadiumMode || Object.keys(capacityOverrides).length
    || SIDES.some(({ id }) => draft.standTiers[id] !== (stadium.standTiers?.[id] ?? stadium.tiers)
      || draft.standDesigns[id] !== (stadium.standDesigns ?? defaultStandDesigns(stadium.architecture, club.id))[id]));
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
      const placedSides = SIDES.filter(side => draft.groundLayout?.stands[side.id]);
      const standCost = placedSides.reduce((sum, side) => sum + getStandBuildCost(draft.standDesigns[side.id], draft.standTiers[side.id], 12_000), 0);
      const finishCost = placedSides.length * 275_000 + placedSides.reduce((sum, side) => sum + ROOF_COST[draft.standRoofs[side.id]], 0);
      const cornerCost = CORNERS.reduce((sum, corner) => sum + (draft.cornerStands[corner.id] ? 265_000 + (draft.cornerStandDesigns[corner.id] === "curved-corner" ? 0 : 145_000) : 0), 0);
      const boxCost = Object.values(draft.executiveBoxesBySide).reduce((sum, count) => sum + count * 18_000, 0);
      const facilityCost = LEVEL_FACILITIES.reduce((sum, item) => {
        const level = Number(draft[item.key] ?? 0);
        const layout = item.asset ? draft.facilityPlan[item.asset] : null;
        return sum + level * item.unitCost * (layout ? facilityBuildFactor(layout) : 1);
      }, 0);
      const equipmentCost = draft.floodlights * 145_000 + Math.max(0, draft.pitchQuality - 3) * 150_000 + Math.max(0, (draft.drainage - 60) / 20) * 65_000 + (draft.pitchSurface === "Hybrid 5G" ? 1_050_000 : 0) + (draft.underfloorHeating ? 1_300_000 : 0);
      return 5_500_000 + siteCost + standCost + finishCost + cornerCost + boxCost + facilityCost + equipmentCost + stadiumSeatExpansionCost(0, capacity, !draft.seats || draft.standing);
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
    const existingSizes = getStandCapacities(stadium, currentDesigns);
    const addedStandSeats = SIDES.reduce((sum, side) => sum + Math.max(0, standSeats[side.id] - existingSizes[side.id]), 0);
    const netStandSeats = SIDES.reduce((sum, side) => sum + standSeats[side.id] - existingSizes[side.id], 0);
    const addedCornerSeats = Math.max(0, capacity - stadium.capacity - netStandSeats);
    const seatingCost = (draft.seats !== stadium.seats ? 180_000 : 0) + (draft.standing !== stadium.standing ? 190_000 : 0)
      + (draft.seats && !draft.standing && (!stadium.seats || stadium.standing) ? Math.min(stadium.capacity, capacity) * 450 : 0)
      + stadiumSeatExpansionCost(0, addedStandSeats + addedCornerSeats, !draft.seats || draft.standing);
    const ownedLand = new Set(stadium.acquiredLand ?? []);
    const landCost = (draft.acquiredLand ?? []).filter((side) => !ownedLand.has(side)).reduce((sum, side) => sum + siteParcelAcquisitionCost(stadium.siteSetting, side, stadium.capacity), 0);
    const architecturalRefit = draft.architecture !== stadium.architecture ? Math.round(stadium.capacity * 18 / 1000) * 1000 : 0;
    return architecturalRefit + standCost + finishCost + roofCost + boxCost + cornerCost + cornerDesignCost + facilityCost + landCost + seatingCost + Math.abs(draft.floodlights - stadium.floodlights) * 145_000 + Math.abs(draft.pitchQuality - stadium.pitchQuality) * 150_000 + Math.ceil(Math.abs(draft.drainage - stadium.drainage) / 20) * 65_000 + (draft.pitchSurface !== (stadium.pitchSurface ?? "Natural grass") ? 1_050_000 : 0) + (draft.underfloorHeating !== (stadium.underfloorHeating ?? false) ? 1_300_000 : 0) + (draft.pitchCondition === 100 && (stadium.pitchCondition ?? 82) < 100 ? 420_000 : 0);
  }, [club.colors, club.id, draft, newStadiumMode, newStadiumSiteSide, stadium, capacity, standSeats]);
  const currentCommercialIncome = estimateStadiumCommercialIncome(stadium, club.reputation);
  const projectedCommercialIncome = estimateStadiumCommercialIncome(draft, club.reputation);
  const nextIncomePerExecutiveSuite = Math.round((350 + club.reputation * 1.2) * (0.65 + club.reputation / 100));
  const selectedFamily = identifyStadiumFamily(club.id, draft.standDesigns, draft.architecture);
  const changed = cost > 0;
  const reserve = career.ownershipCareer ? getOwnerReserve(career, club.id, getOwnerClubPolicy(career, club.id).reserveMonths) : 0;
  const funding = getConstructionFunding(cost, club.balance, reserve);
  const duration = Math.max(2, Math.ceil(cost / 850_000));
  // The blueprint represents the completed ground. Live closures are shown separately.
  const previewDraft = useMemo(() => ({ ...draft, capacity, standCapacities: sizedPlan ? standSeats : undefined, project: null }), [draft, capacity, standSeats, sizedPlan]);
  const inspectionFixture = getNextFixture(career);
  const inspectionDate = inspectionFixture?.homeClubId === club.id ? inspectionFixture.date : getCalendarDate(career);
  const inspectionGround = useMemo(() => inspectionMode === "blueprint" ? previewDraft : forecastStadiumAtDate(stadium, getCalendarDate(career), inspectionDate), [inspectionMode, previewDraft, stadium, career, inspectionDate]);
  const campusAccess = useMemo(() => summaryTab === "inspection" ? getCampusAccessPlan(inspectionGround) : null, [summaryTab, inspectionGround]);
  const setStandCapacity = (side: StandSide, value: number) => setCapacityOverrides(current => ({ ...current, [side]: Math.max(0, Math.min(MAX_STAND_CAPACITY, Math.round(value))) }));
  const applyGroundTarget = () => {
    const target = Number(groundTarget);
    if (!Number.isFinite(target) || target < 1000 || target > 120000) { setMessage("Enter a ground capacity between 1,000 and 120,000."); return; }
    const sizes = allocateGroundTarget(target, draft.cornerStands);
    setCapacityOverrides(sizes);
    setDraft(current => ({ ...current, standTiers: Object.fromEntries(SIDES.map(({ id }) => [
      id, Math.min(getStandMaxTiers(current.standDesigns[id]), Math.max(1, Math.ceil(sizes[id] / 5000)))
    ])) as StandTiers }));
    setMessage("Capacity target applied. Review the construction quote before submitting.");
  };

  const change = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((current) => ({ ...current, [key]: value }));
  const previewFamily = () => {
    const plan = getStadiumFamilyPlan(club.id, familyChoice);
    if (!plan) return;
    setBeforeFamily(draft);
    setDraft(current => ({ ...current, architecture: plan.architecture, standDesigns: plan.designs,
      standTiers: plan.tiers, standRoofs: plan.roofs, roof: plan.roof, standFacades: defaultStandFacades(plan.designs),
      cornerStands: plan.corners }));
    setSelectedStand("south");
    setEditingStand("south");
    setPickerSide(null);
    setMessage("Blueprint preview applied. Review the cost and submit it for board approval when ready.");
  };
  const undoFamily = () => {
    if (!beforeFamily) return;
    setDraft(current => ({ ...current, architecture: beforeFamily.architecture, standDesigns: beforeFamily.standDesigns,
      standTiers: beforeFamily.standTiers, standRoofs: beforeFamily.standRoofs, roof: beforeFamily.roof,
      standFacades: beforeFamily.standFacades, cornerStands: beforeFamily.cornerStands }));
    setBeforeFamily(null);
    setMessage("Previous stand structure restored.");
  };
  const updateSideTier = (side: StandSide, delta: number) => {
    const nextTiers = { ...draft.standTiers, [side]: Math.max(1, Math.min(getStandMaxTiers(draft.standDesigns[side]), draft.standTiers[side] + delta)) };
    if (capacityOverrides[side] !== undefined) {
      const resized = resizeStandCapacities(standSeats, draft.standTiers, nextTiers, draft.standDesigns, draft.standDesigns);
      setCapacityOverrides(current => ({ ...current, [side]: resized[side] }));
    }
    change("standTiers", nextTiers);
  };
  const chooseStandDesign = (side: StandSide, designId: StandDesignId) => {
    const selectedDesign = getStandDesign(designId);
    if (capacityOverrides[side] !== undefined) {
      const resized = resizeStandCapacities(standSeats, draft.standTiers, { ...draft.standTiers, [side]: selectedDesign.preferredTiers }, draft.standDesigns, { ...draft.standDesigns, [side]: designId });
      setCapacityOverrides(current => ({ ...current, [side]: resized[side] }));
    }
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
    const { key, before, beforeLevel, levelKey, beforeLocation } = placementDecision;
    setDraft((current) => ({ ...current, [levelKey]: beforeLevel, facilityPlan: { ...current.facilityPlan, [key]: { ...current.facilityPlan[key], position: before, location: beforeLocation ?? current.facilityPlan[key].location } } }));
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
  const placeOnOwnedLand = (asset: StadiumFacilityKey, side: StadiumLandSide, levelKey: keyof Stadium, level: number) => {
    const dimensions = getStadiumSiteDimensions(capacity, draft.standTiers, draft.standDesigns, standSeats);
    const occupied = LEVEL_FACILITIES.flatMap(item => {
      if (!item.asset || item.asset === asset || Number(draft[item.key] ?? 0) <= 0) return [];
      const layout = draft.facilityPlan[item.asset];
      const footprint = getFacilityFootprint(item.asset, Number(draft[item.key]), layout.size, capacity);
      const position = layout.position ?? defaultFacilityPosition(item.asset, layout.location, footprint.width, footprint.depth, dimensions.x, dimensions.z);
      return [{ key: item.asset, ...position, ...footprint }];
    });
    const footprint = getFacilityFootprint(asset, Math.max(1, level), draft.facilityPlan[asset].size, capacity);
    const position = findStadiumParcelPosition(side, dimensions.x, dimensions.z, footprint.width, footprint.depth, occupied, asset);
    if (!position) { setMessage("There is no clear space on that plot for this facility size."); return; }
    focusLand(side);
    setPlacementFacility(null);
    setPlacementBaseline(null);
    setPlacementDecision({ key: asset, levelKey, beforeLevel: level, before: draft.facilityPlan[asset].position, beforeLocation: draft.facilityPlan[asset].location, placed: position });
    setDraft(current => ({ ...current, [levelKey]: Math.max(1, level), facilityPlan: { ...current.facilityPlan, [asset]: { ...current.facilityPlan[asset], location: side, position } } }));
  };
  const developOwnedPlot = (side: StadiumLandSide) => {
    const item = LEVEL_FACILITIES.find(entry => entry.asset === landFacility);
    if (!item) return;
    setSelectedFacility(landFacility);
    setActiveUpgradeTool(item.group === "development" ? "youth" : item.key === "carParkLevel" || item.key === "transportHubLevel" ? "transport" : "commercial");
    placeOnOwnedLand(landFacility, side, item.key, Number(draft[item.key] ?? 0));
  };
  const updateStandRoof = (side: StandSide, roof: Roof) => setDraft((current) => ({ ...current, standRoofs: { ...current.standRoofs, [side]: roof } }));
  const updateExecutiveBoxes = (side: StandSide, delta: number) => setDraft((current) => {
    const executiveBoxesBySide = { ...current.executiveBoxesBySide, [side]: Math.max(0, Math.min(48, current.executiveBoxesBySide[side] + delta * 4)) };
    return { ...current, executiveBoxesBySide, boxes: Object.values(executiveBoxesBySide).reduce((sum, value) => sum + value, 0) };
  });
  const toggleCorner = (corner: CornerSide) => change("cornerStands", { ...draft.cornerStands, [corner]: !draft.cornerStands[corner] });
  const updateCornerDesign = (corner: CornerSide, design: StandDesignId) => change("cornerStandDesigns", { ...draft.cornerStandDesigns, [corner]: design });
  const startNewStadiumDesign = () => {
    if (stadium.project || !hasNewStadiumApproval(club)) return;
    setBeforeFamily(null);
    setCapacityOverrides({});
    setDraft(createNewGroundDraft(stadium, club.colors[0], club.id, club.city));
    setNewGroundFallback(false);
    setNewStadiumMode(true);
    setNewStadiumSiteSide(null);
    setSelectedStand(null);
    setPickerSide(null);
    setEditingStand(null);
    setSelectedFacility(null);
    setActiveUpgradeTool("stands");
    setPlacingNewPitch(false);
    setMessage("");
  };
  const returnToCurrentStadium = () => {
    setBeforeFamily(null);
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
    const next = purchaseStadiumLand(career, side);
    if (next === career) { setMessage("Purchase requires board confidence of 35%, enough club cash and no active construction."); return; }
    setCareer(next);
    setDraft(current => ({ ...current, acquiredLand: [...new Set([...(current.acquiredLand ?? []), side])] }));
    focusLand(side);
    setMessage(side + " plot purchased. Select a facility and place it on the owned land.");
  };
  const changeEveryRoof = (roof: Roof) => setDraft((current) => ({ ...current, roof, standRoofs: { north: roof, east: roof, south: roof, west: roof } }));
  const build = () => {
    if (!changed || stadium.project) return;
    if (newStadiumMode && !newStadiumSiteSide) { setMessage("Choose one of the empty development plots before submitting a new stadium plan."); setActiveUpgradeTool("land"); return; }
    if (newStadiumMode && (!draft.groundLayout || !groundIsBuildable(draft.groundLayout))) { setMessage("Place the pitch and all four stands before submitting the plan."); return; }
    if (placementDecision) { setMessage("Confirm or undo the current building location before submitting the project."); return; }
    if (!newStadiumMode) {
      const { x, z } = getStadiumSiteDimensions(capacity, draft.standTiers, draft.standDesigns, standSeats);
      const sites = LEVEL_FACILITIES.flatMap(item => {
        if (!item.asset || Number(draft[item.key] ?? 0) <= 0) return [];
        const layout = draft.facilityPlan[item.asset];
        const footprint = getFacilityFootprint(item.asset, Number(draft[item.key]), layout.size, draft.capacity);
        const position = layout.position ?? defaultFacilityPosition(item.asset, layout.location, footprint.width, footprint.depth, x, z);
        return [{ key: item.asset, ...position, ...footprint }];
      });
      const explicit = sites.filter(site => draft.facilityPlan[site.key].position);
      const issue = validateStadiumFacilityPlots(capacity, x, z, draft.acquiredLand ?? [], explicit);
      const overlap = explicit.find(site => sites.some(other => other.key !== site.key && Math.abs(site.x - other.x) < (site.width + other.width) / 2 + 3 && Math.abs(site.z - other.z) < (site.depth + other.depth) / 2 + 3));
      if (issue || overlap) { setMessage((issue ?? FACILITY_DESIGNS[overlap!.key].label + " overlaps another facility.") + " Adjust its location or size before submitting."); setActiveUpgradeTool("youth"); return; }
    }
    if (capacity < 1000 || draft.floodlights < 1) { setMessage("A ground needs at least 1,000 places and working floodlights."); return; }
    const upgrades: Partial<Stadium> = {
      ...draft, standCapacities: sizedPlan ? standSeats : stadium.standCapacities,
      ...(newStadiumMode ? { name: draft.name.trim() || `${club.city} Stadium`, groundSite: newStadiumSiteSide! } : {}),
      tiers: Math.max(...Object.values(draft.standTiers)), boxes: Object.values(draft.executiveBoxesBySide).reduce((sum, value) => sum + value, 0), corners: Object.values(draft.cornerStands).every(Boolean), capacity,
      carPark: draft.carParkLevel > 0, superstore: draft.superstoreLevel > 0, restaurant: draft.restaurantLevel > 0, hotel: draft.hotelLevel > 0,
    };
    const name = newStadiumMode ? `New stadium · ${draft.name.trim() || club.city}` : draft.pitchCondition === 100 && (stadium.pitchCondition ?? 82) < 100 ? "Pitch relay and grounds renewal" : `Stadium redevelopment · ${club.name}`;
    const next = startStadiumProject(career, name, cost, duration, upgrades);
    if (next === career) setMessage(club.boardTrust < 35 ? "The board needs at least 35% confidence to approve the plan." : `Commissioning requires a ${MONEY(funding.deposit)} deposit. The remaining milestones are due during construction.`);
    else {
      setBeforeFamily(null);
      if (newStadiumMode) newGroundProjectSubmittedRef.current = true;
      setCareer(next);
      setMessage(newStadiumMode ? "The board approved the new ground. Your current stadium remains in use until it opens." : "The board approved the project. Construction will progress as the calendar advances.");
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
        {Boolean(stadium.acquiredLand?.length) && <div className="facility-placement-actions"><span>Place on owned land</span>{stadium.acquiredLand?.filter(side => side !== stadium.groundSite).map(side => <button type="button" className="button button-secondary button-small" key={side} disabled={Boolean(placementDecision)} onClick={() => placeOnOwnedLand(asset, side, key, level)}>{side} plot</button>)}</div>}
        <p>Click an open plot on the campus or select an owned plot. Confirm or undo the location before submitting the project.</p>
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
    <div className="section-heading facilities-heading"><div><p className="eyebrow">GROUND · CAMPUS</p><h1>Club Facilities</h1></div><div className="facilities-heading-actions"><span className="venue-league-check"><BadgeCheck size={14} /> {stadium.capacity.toLocaleString("en-GB")} capacity · {stadium.floodlights > 0 ? "Floodlights" : "No floodlights"}</span>{!newStadiumMode && <details className="ground-start-menu"><summary>Build New Stadium</summary><div><p>{hasNewStadiumApproval(club) ? "Approval granted. Start with an empty site." : "Board approval is required."}</p>{!hasNewStadiumApproval(club) && onBoardRequests && <button type="button" className="button button-secondary" onClick={onBoardRequests}>Board Requests</button>}<button type="button" className="button button-primary" disabled={Boolean(stadium.project) || !hasNewStadiumApproval(club)} onClick={startNewStadiumDesign}>Start New Stadium</button></div></details>}</div></div>
    {message && <p className="approval-message campus-status" role="status">{message}</p>}
    <div className={`stadium-layout stadium-layout-rich ${newStadiumMode ? "new-ground-layout" : ""} ${activeUpgradeTool === null ? "stadium-controls-collapsed" : ""}`}>
      <section className={`stadium-preview-panel ${newStadiumMode ? "is-new-stadium" : ""}`}><div className="stadium-preview-header"><div><p className="eyebrow">{newStadiumMode ? "NEW STADIUM · EMPTY SITE" : "LIVE ARCHITECTURAL PREVIEW"}</p><h2>{newStadiumMode ? draft.name : stadium.name}</h2><span>{newStadiumMode ? newStadiumSiteSide ? `${club.city} · ${newStadiumSiteSide} vacant development plot` : `${club.city} · choose an empty plot` : `${club.city} · ${club.country} · Opened ${stadium.openedYear ?? "—"}`}</span></div><div className="ground-signature"><small>GROUND CHARACTER</small><strong>{selectedFamily ?? getGroundSignature(club.id,draft.architecture,draft.siteSetting,club.city).name}</strong><span>{selectedFamily ? STADIUM_FAMILY_DESCRIPTIONS[selectedFamily] : getGroundSignature(club.id,draft.architecture,draft.siteSetting,club.city).feature}</span></div><div className="capacity-chip"><small>PROJECTED CAPACITY</small><strong>{capacity.toLocaleString("en-GB")}</strong></div></div>
        {(preferPlan || forcePlan) && !newStadiumMode && <div className="stadium-mobile-view" role="group" aria-label="Stadium rendering"><button type="button" aria-pressed={planOnly} onClick={() => { setForcePlan(true); setMobile3d(false); setStadiumSceneReady(false); }}>Plan view</button><button type="button" aria-pressed={!planOnly} onClick={() => { setForcePlan(false); setMobile3d(true); }}>3D view</button></div>}
        <div className="stadium-canvas rich-stadium-canvas">{<div hidden={newStadiumMode} className="stadium-external-zoom" role="group" aria-label="Stadium zoom"><button type="button" aria-label="Zoom out" onClick={() => setZoomCommand(v => ({ direction: "out", sequence: (v?.sequence ?? 0) + 1 }))}>−</button><span>Zoom</span><button type="button" aria-label="Zoom in" onClick={() => setZoomCommand(v => ({ direction: "in", sequence: (v?.sequence ?? 0) + 1 }))}>+</button></div>}
          {newStadiumMode ? planOnly || newGroundFallback ? <NewGroundPlan club={club} tiers={draft.standTiers} layout={draft.groundLayout ?? emptyGroundLayout()} placingPitch={placingNewPitch} selected={selectedStand} onPitch={(pitch) => { if (!newStadiumSiteSide) return; change("groundLayout", { ...(draft.groundLayout ?? emptyGroundLayout()), pitch }); setPlacingNewPitch(false); }} onStand={(side) => { selectStand(side); }} /> : <StadiumSceneBoundary onFailure={() => setNewGroundFallback(true)}><NewGroundScene club={club} stadiumName={draft.name} onUnavailable={() => setNewGroundFallback(true)} layout={draft.groundLayout ?? emptyGroundLayout()} designs={draft.standDesigns} tiers={draft.standTiers} seats={draft.standSeatColors} roofs={draft.standRoofs} placingPitch={placingNewPitch} selected={selectedStand}
            onPitch={(pitch) => { if (!newStadiumSiteSide) return; change("groundLayout", { ...(draft.groundLayout ?? emptyGroundLayout()), pitch }); setPlacingNewPitch(false); }}
            onStand={(side) => { selectStand(side); }} /></StadiumSceneBoundary> : <>{planOnly ? <StadiumScenePreview zoomCommand={zoomCommand} club={club} draft={previewDraft} selectedStand={selectedStand} onSelectStand={selectStand} placementFacility={placementFacility} onPlaceFacility={placeFacility} /> : !stadiumSceneReady ? <div className="stadium-ground-loading" aria-label={stadium.name + " ground preview"}><ClubGroundArtwork club={{ ...club, stadium: draft }} /><div><span>Preparing interactive 3D view</span><button type="button" onClick={() => setForcePlan(true)}>Open Ground Plan</button></div></div> : null}{!planOnly && <StadiumSceneBoundary onFailure={() => { setForcePlan(true); setStadiumSceneReady(false); setMobile3d(false); }}><StadiumScene landFocus={landFocus} zoomCommand={zoomCommand} club={club} draft={previewDraft} selectedStand={selectedStand} onSelectStand={selectStand} placementFacility={placementFacility} onPlaceFacility={placeFacility} externalFacilitiesFallback onSceneReady={handleSceneReady} onSceneUnavailable={() => { setForcePlan(true); setStadiumSceneReady(false); }} /></StadiumSceneBoundary>}</>}
        </div>
        <section className="stadium-capacity-planner" aria-label="Capacity planning">
          <div><small>CAPACITY PLANNING</small><strong>{stadium.capacity.toLocaleString("en-GB")} → {capacity.toLocaleString("en-GB")}</strong><span>{capacity >= stadium.capacity ? "+" : "−"}{Math.abs(capacity - stadium.capacity).toLocaleString("en-GB")} places · {MONEY(cost)} total project</span></div>
          <label>Ground capacity target<input className="field-input" type="number" min={1000} max={120000} step={100} value={groundTarget} onChange={event => setGroundTarget(event.target.value)} /></label>
          <button type="button" className="button button-secondary button-small" onClick={applyGroundTarget}>Apply target</button>
          <button type="button" className="button button-secondary button-small" onClick={() => setCapacityOverrides({})}>Reset sizing</button>
          <p>Set a whole-ground target or adjust each stand below. Additional seated places cost £2,500 each before structural work. Attendance depends on demand and access.</p>
        </section>
        {!newStadiumMode && <nav className="stadium-stand-quick-select" aria-label="Select a stand to upgrade">
          {SIDES.map((side) => <button type="button" key={side.id} aria-pressed={selectedStand === side.id} aria-label={`Select ${draft.standNames[side.id]} to upgrade, ${tiers[side.id]} tiers`} onClick={() => selectStand(side.id)}>
            <span>{side.label.replace(" stand", "")}</span><strong>{draft.standNames[side.id]}</strong><small>{tiers[side.id]} tier{tiers[side.id] === 1 ? "" : "s"} · Select to upgrade</small>
          </button>)}
        </nav>}
        {selectedStand && !newStadiumMode && <section className="stand-impact-panel" aria-label="Selected stand impact">
          <header><div><small>STAND IMPACT</small><strong>{draft.standNames[selectedStand] || `${selectedStand} stand`}</strong></div><span>{changed ? "Blueprint preview" : "Current configuration"}</span></header>
          <div className="stand-impact-metrics">
            <div><small>Estimated stand seats</small><b>{standSeats[selectedStand].toLocaleString("en-GB")}</b></div>
            <div><small>Structure quote</small><b>{MONEY(quoteStandStructure(stadium, selectedStand, draft.standDesigns[selectedStand], draft.standTiers[selectedStand], stadium.standDesigns ?? defaultStandDesigns(stadium.architecture, club.id)))}</b><span>Excludes seats, finishes and fittings</span></div>
            <div><small>Ground capacity</small><b>{capacity.toLocaleString("en-GB")}</b><span>{capacity === stadium.capacity ? "Unchanged" : `${capacity > stadium.capacity ? "+" : "−"}${Math.abs(capacity - stadium.capacity).toLocaleString("en-GB")} seats`}</span></div>
            <div><small>Roofed main stands</small><b>{estimateMainStandRoofCoverage(draft.standTiers, draft.standDesigns, draft.standRoofs)}%</b></div>
            <div><small>Indicative gate</small><b>{MONEY(estimateMatchdayGate({ ...club, stadium: previewDraft }, undefined, getCalendarDate(career)).gate)}</b><span>At current ticket price</span></div>
          </div>
          <p>Seat allocation and gate are estimates. Weather, demand and access can change attendance.</p>
        </section>}
        {placementDecision && <div className="facility-placement-confirmation" role="status"><div><small>LOCATION PREVIEW · {FACILITY_DESIGNS[placementDecision.key].label.toUpperCase()}</small><strong>Keep this plot?</strong><span>Campus coordinates {Math.round(placementDecision.placed.x)}, {Math.round(placementDecision.placed.z)}. The building remains a preview until board approval.</span></div><div><button type="button" className="button button-secondary button-small" onClick={undoFacilityPlacement}>Undo move</button><button type="button" className="button button-primary button-small" onClick={confirmFacilityPlacement}>Confirm location</button></div></div>}
        {newStadiumMode ? <div className="ground-build-steps">
          <div className="ground-build-step"><span>01 · SITE</span><strong>Choose Vacant Land</strong><div className="ground-build-options">{STADIUM_LAND_SIDES.map(side => <button key={side.id} type="button" aria-pressed={newStadiumSiteSide === side.id} onClick={() => chooseNewStadiumSite(side.id)}>{side.label}</button>)}</div></div>
          <div className="ground-build-step"><span>02 · PITCH</span><strong>{draft.groundLayout?.pitch ? "Pitch Placed" : "Place The Pitch"}</strong><small>{placingNewPitch ? "Tap the ground in the 3D view to position the pitch." : "Place it in the centre or choose a position on the plot."}</small><div className="ground-build-options"><button type="button" disabled={!newStadiumSiteSide} onClick={() => { if (!draft.groundLayout?.pitch) change("groundLayout", { ...(draft.groundLayout ?? emptyGroundLayout()), pitch: { x: 0, z: 0, rotation: 0 } }); setPlacingNewPitch(false); }}>Place In Centre</button><button type="button" disabled={!newStadiumSiteSide} onClick={() => setPlacingNewPitch(v => !v)}>{placingNewPitch ? "Cancel Placement" : "Place On Site"}</button></div></div>
          <div className="ground-build-step"><span>03 · STANDS</span><strong>Add Stands</strong><small>Each stand snaps to the pitch.</small><div className="ground-build-options">{SIDES.map(side => <button key={side.id} type="button" disabled={!draft.groundLayout?.pitch} aria-pressed={selectedStand === side.id} onClick={() => {
            const layout = draft.groundLayout ?? emptyGroundLayout();
            if (!layout.stands[side.id]) change("groundLayout", { ...layout, stands: { ...layout.stands, [side.id]: true } });
            setSelectedStand(side.id); setPickerSide(side.id); setActiveUpgradeTool("stands");
          }}>{draft.groundLayout?.stands[side.id] ? side.label.replace(" stand", " ✓") : "+ " + side.label.replace(" stand", "")}</button>)}</div></div>
        </div> : <div className={`stadium-selection-bar ${selectedStand ? "has-selection" : ""}`} aria-live="polite"><div><small>{selectedStand ? "STAND SELECTED" : newStadiumMode ? "NEW GROUND DESIGN" : "STAND DESIGNER"}</small><strong>{selectedStand ? SIDES.find((side) => side.id === selectedStand)?.label : newStadiumMode ? newStadiumSiteSide ? "Select a stand around this empty site" : "Choose a vacant site to begin" : "Choose a stand to redesign"}</strong>{!selectedStand && <span>{newStadiumMode ? "This open plot is separate from the current neighborhood. Pick a site and then choose stands to design around your new pitch." : "Select a side on the stadium to open its upgrade controls."}</span>}</div>{selectedStand && !newStadiumMode ? <button type="button" className="button button-primary button-small" aria-expanded={pickerSide === selectedStand} onClick={() => { setEditingStand(null); setPickerSide(pickerSide === selectedStand ? null : selectedStand); }}>{pickerSide === selectedStand ? "Close designs" : "Open stand designs"}</button> : !newStadiumMode ? <button type="button" className="button button-primary button-small" onClick={() => { const side = "north"; setSelectedStand(side); setEditingStand(null); setPickerSide(side); setActiveUpgradeTool("stands"); }}>Design a stand <Building2 size={14} /></button> : null}</div>}
        <nav className="facility-summary-tabs" aria-label="Club facilities overview" role="tablist">{FACILITY_SUMMARY_TABS.map((tab) => <button type="button" role="tab" key={tab.id} id={`facility-summary-tab-${tab.id}`} aria-selected={summaryTab === tab.id} aria-controls="facility-summary-panel" className={summaryTab === tab.id ? "active" : ""} onClick={() => setSummaryTab(tab.id)}>{tab.label}</button>)}</nav>
        <div className="facility-summary-panel" role="tabpanel" id="facility-summary-panel" aria-labelledby={`facility-summary-tab-${summaryTab}`}>
          {summaryTab === "overview" && <><div><small>CAPACITY</small><strong>{capacity.toLocaleString("en-GB")}</strong></div><div><small>HOME MATCH REVENUE</small><strong>{MONEY(projectedCommercialIncome)}</strong></div><div><small>GROUND STANDARD</small><strong>{stadium.tiers} tier · {draft.pitchCondition}% pitch</strong></div><div><small>PROJECT STATUS</small><strong>{stadium.project ? `${stadium.project.weeksLeft} weeks left` : changed ? "Blueprint in review" : "Ready for planning"}</strong></div></>}
          {summaryTab === "inspection" && (() => {
            const fixture = getNextFixture(career);
            const date = fixture?.homeClubId === club.id ? fixture.date : getCalendarDate(career);

            const inspectedTiers = inspectionGround.standTiers ?? { north: inspectionGround.tiers, east: inspectionGround.tiers, south: inspectionGround.tiers, west: inspectionGround.tiers };
            const inspectedDesigns = inspectionGround.standDesigns ?? defaultStandDesigns(inspectionGround.architecture, club.id);
            const inspectedRoofs = inspectionGround.standRoofs ?? defaultStandRoofs(inspectionGround.roof);
            const coverage = estimateMainStandRoofCoverage(inspectedTiers, inspectedDesigns, inspectedRoofs);
            const pitch = getPitchInspection(inspectionGround.pitchCondition ?? 82, inspectionGround.drainage ?? 75, inspectionGround.underfloorHeating ?? false);
            const conditions = assessMatchdayConditions(inspectionGround, date, club.country);
            return <section className="ground-inspection" aria-label="Ground inspection">
              <header><strong>Ground inspection</strong><small>{inspectionMode === "blueprint" ? "Completed blueprint" : "Kickoff forecast"} · Indicative</small></header>
              <div className="stadium-mobile-view" role="group" aria-label="Inspection scenario">
                <button type="button" aria-pressed={inspectionMode === "kickoff"} onClick={() => setInspectionMode("kickoff")}>Next matchday</button>
                <button type="button" aria-pressed={inspectionMode === "blueprint"} onClick={() => setInspectionMode("blueprint")}>Completed blueprint</button>
              </div>
              {inspectionMode === "kickoff" && stadium.project && <p>{conditions.constructionClosedSeats.toLocaleString("en-GB")} seats closed at kickoff. Forecast assumes milestone funding is available.</p>}
              <div className="ground-inspection-grid">
                <article><small>MAIN STAND COVERAGE</small><strong>{coverage}%</strong><meter min={0} max={100} value={coverage} /><span>Estimated share on roofed main stands; excludes corners.</span><button type="button" onClick={() => setActiveUpgradeTool("stands")}>Review stands</button></article>
                <article><small>PLAYING SURFACE</small><strong>{pitch.condition} · {Math.round(inspectionGround.pitchCondition ?? 82)}%</strong><meter min={0} max={100} value={inspectionGround.pitchCondition ?? 82} /><span>{inspectionGround.pitchSurface} · {pitch.priority}</span><button type="button" onClick={() => setActiveUpgradeTool("pitch")}>Review pitch</button></article>
                <article><small>DRAINAGE & HEATING</small><strong>{pitch.drainage}</strong><meter min={0} max={100} value={inspectionGround.drainage} /><span>Drainage {inspectionGround.drainage}% · Heating {pitch.heating.toLowerCase()}</span><button type="button" onClick={() => setActiveUpgradeTool("pitch")}>Review systems</button></article>
                <article><small>OPERATING FORECAST · {date}</small><strong>{conditions.weather} · {conditions.surface}% surface</strong><meter min={0} max={100} value={conditions.surface} /><span>Safe access limit {matchdayCapacity(conditions).toLocaleString("en-GB")} · Risk {conditions.operatingRisk}/100</span><span>{conditions.notes.join(" · ") || "No significant operational warnings"}</span></article>
                <article><small>ENTRY & QUEUES</small><strong>{conditions.entry.lanes} lanes · {conditions.entry.entryLimit.toLocaleString("en-GB")} entry limit</strong><span>{conditions.entry.crossingWidth.toFixed(1)} m per crossing · {conditions.entry.bottleneck} is the limiting factor</span><span>Full-capacity peak queue estimate: {conditions.entry.queue.toLocaleString("en-GB")} people in 30 minutes</span><button type="button" onClick={() => setActiveUpgradeTool("transport")}>Review transport</button></article>
                <article><small>CAMPUS WALKWAYS</small><strong>{campusAccess?.connected ?? 0} / {campusAccess?.total ?? 0} connected</strong><span>{campusAccess?.disconnected.length ? `Review: ${campusAccess.disconnected.join(", ")}` : "Clear routes to facility entrances"}</span></article>
                <article><small>ACCESS & OPERATIONS</small><strong>Security level {inspectionGround.securityLevel}</strong><span>Transport level {inspectionGround.transportHubLevel} · Road level {inspectionGround.siteRoadLevel}</span><button type="button" onClick={() => setActiveUpgradeTool("transport")}>Review access</button></article>
              </div>
              <div className="campus-route-list" aria-label="Stand entry capacity"><strong>Stand entry forecast</strong>{conditions.entry.standForecasts.map(stand => <div key={stand.side}><span>{stand.side[0].toUpperCase() + stand.side.slice(1)} · {stand.lanes} lanes</span><b>{stand.throughput.toLocaleString("en-GB")} people / 30 min</b><small>{stand.demand.toLocaleString("en-GB")} arriving · {stand.queue.toLocaleString("en-GB")} queued{stand.queue > 0 ? ` · Limit: ${stand.constraint}` : ""}</small></div>)}<small>Indicative full-capacity peak. Each stand is assessed independently.</small></div>
              {campusAccess && campusAccess.sites.length > 0 && <div className="campus-route-list"><strong>Facility route inspection</strong>{campusAccess.sites.map(site => <div key={site.key}><span>{site.label}</span><b className={site.path ? "route-clear" : "route-warning"}>{site.path ? `${site.length} m · clear route` : site.owned ? "No clear route" : "Outside club land"}</b></div>)}<small>Indicative ground-level routes with building clearance. Road crossings and entry throughput are indicative estimates.</small></div>}
            </section>;
          })()}
          {summaryTab === "capacity" && <><div><small>CAPACITY</small><strong>{capacity.toLocaleString("en-GB")}</strong></div><div><small>STAND TIERS · N / E / S / W</small><strong>{tiers.north} · {tiers.east} · {tiers.south} · {tiers.west}</strong></div><div><small>EXECUTIVE BOXES</small><strong>{draft.boxes}</strong></div><div><small>SEATING</small><strong>{!draft.seats ? "Terracing" : draft.standing ? "Safe standing" : "All seated"}</strong></div></>}
          {summaryTab === "revenue" && <><div><small>CURRENT / HOME MATCH</small><strong>{MONEY(currentCommercialIncome)}</strong></div><div><small>AFTER THIS PLAN / MATCH</small><strong>{MONEY(projectedCommercialIncome)}</strong></div><div><small>YEAR-ROUND TRADE / PLAN</small><strong>{MONEY(getStadiumTrading(draft, club.reputation, Math.floor(leagueDefinition(club.leagueId).rounds / 2)).yearRound)} / year</strong></div><div><small>EXECUTIVE SUITES</small><strong>{draft.boxes} · {MONEY(nextIncomePerExecutiveSuite)} each</strong></div></>}
          {summaryTab === "plan" && <>{stadium.project && <div><small>SEATS TEMPORARILY CLOSED</small><strong>{constructionSeatClosures(stadium).toLocaleString("en-GB")}</strong></div>}<div><small>PROJECT COST</small><strong>{changed ? MONEY(cost) : "No changes"}</strong></div><div><small>CONSTRUCTION</small><strong>{changed ? `${duration} weeks` : "—"}</strong></div><div><small>BOARD CONFIDENCE</small><strong>{club.boardTrust}% · {club.boardTrust >= 35 ? "Eligible" : "Below threshold"}</strong></div><div><small>ACTIVE PROJECT</small><strong>{stadium.project ? `${stadium.project.name} · ${stadium.project.weeksLeft} left` : "No construction"}</strong></div></>}
          {summaryTab === "plan" && (stadium.project ? <StadiumWorkSchedule stadium={stadium} project={stadium.project} today={getCalendarDate(career)} /> : changed ? <StadiumWorkSchedule stadium={stadium} proposed today={getCalendarDate(career)} project={{ name: newStadiumMode ? "New stadium · Proposed" : "Proposed redevelopment", weeksLeft: duration, totalWeeks: duration, cost, upgrades: { standTiers: draft.standTiers, standDesigns: draft.standDesigns, standRoofs: draft.standRoofs } }} /> : null)}
          {summaryTab === "facilities" && <><div><small>ACADEMY PROGRAMME</small><strong>Level {club.academyLevel} / 20</strong></div><div><small>TRAINING & DEVELOPMENT</small><strong>Level {club.trainingLevel} / 20</strong></div><div><small>SCOUTING NETWORK</small><strong>Level {club.scoutLevel} / 20</strong></div><div><small>PITCH</small><strong>{draft.pitchQuality}/5 · {draft.drainage}% drainage</strong></div></>}
          {summaryTab === "finances" && <><div><small>CLUB CASH</small><strong>{MONEY(club.balance)}</strong></div><div><small>TRANSFER BUDGET</small><strong>{MONEY(club.transferBudget)}</strong></div><div><small>WAGE BUDGET / WEEK</small><strong>{MONEY(club.wageBudget)}</strong></div><div><small>PLANNED INVESTMENT</small><strong>{changed ? MONEY(cost) : "No changes"}</strong></div>{changed && funding.schedule.map((payment, index) => <div key={payment.label}><small>{["DUE ON COMMISSIONING", "DUE AT MIDPOINT", "DUE AT HANDOVER"][index]}</small><strong>{MONEY(payment.amount)}</strong></div>)}{changed && <small>{funding.canCommission ? "Deposit funded · later payments require available cash at each milestone." : `Deposit shortfall · ${MONEY(funding.shortfall)}`}</small>}</>}
        </div>
        {summaryTab === "revenue" && (() => {
          const trading = getStadiumTrading(draft, club.reputation, Math.floor(leagueDefinition(club.leagueId).rounds / 2));
          return <details className="stadium-trading-details"><summary>Facility trading breakdown</summary>
            <div className="financial-review-table-wrap"><table><thead><tr><th>Business</th><th>Per home match</th><th>Annual trade</th><th>Annual operating costs</th><th>Annual net</th></tr></thead>
              <tbody>{trading.details.filter(line => line.matchday || line.yearRound).map(line => <tr key={line.key}>
                <th scope="row">{line.key}</th><td>{MONEY(line.matchday)}</td><td>{MONEY(line.yearRound)}</td><td>{MONEY(line.operatingCost)}</td><td>{MONEY(line.yearRound - line.operatingCost)}</td>
              </tr>)}</tbody></table></div><small>Annual trade covers non-matchday operations. Matchday operating costs are charged separately when a home fixture is played.</small>
          </details>;
        })()}
      </section>
      {newStadiumMode ? <section className="ground-build-editor panel card-pad">
        <p className="eyebrow">New Stadium</p><h2>Build Plan</h2>
        {selectedStand && draft.groundLayout?.stands[selectedStand] ? <>
          <h3>{SIDES.find(side => side.id === selectedStand)?.label}</h3>
          <label>Stand Design<select className="field-select" value={draft.standDesigns[selectedStand]} onChange={event => chooseStandDesign(selectedStand, event.target.value as StandDesignId)}>
            {STAND_DESIGN_OPTIONS.filter(option => option.id !== "matched-bowl-corner").map(option => <option key={option.id} value={option.id}>{option.name}</option>)}
          </select></label>
          <div className="stepper"><button type="button" aria-label="Remove tier" disabled={draft.standTiers[selectedStand] <= 1} onClick={() => updateSideTier(selectedStand, -1)}>−</button><span>{draft.standTiers[selectedStand]} Tiers</span><button type="button" aria-label="Add tier" disabled={draft.standTiers[selectedStand] >= getStandMaxTiers(draft.standDesigns[selectedStand])} onClick={() => updateSideTier(selectedStand, 1)}>+</button></div>
          <label>Stand capacity<input className="field-input" type="number" min={0} max={MAX_STAND_CAPACITY} step={100} value={standSeats[selectedStand]} onChange={event => setStandCapacity(selectedStand, Number(event.target.value))} /></label>
          <label>Roof<select className="field-select" value={draft.standRoofs[selectedStand]} onChange={event => updateStandRoof(selectedStand, event.target.value as Roof)}>{ROOF_OPTIONS.map(roof => <option key={roof}>{roof}</option>)}</select></label>
          <div className="stand-seat-palette"><span>Seat Colour</span><div>{seatColorOptions.map(option => <button type="button" key={option.value} title={option.label} aria-label={option.label} aria-pressed={draft.standSeatColors[selectedStand] === option.value} style={{ "--seat-swatch": option.value } as CSSProperties} onClick={() => updateStandSetting("standSeatColors", selectedStand, option.value)} />)}</div></div>
          <label>Stand Name<input className="field-input" maxLength={26} value={draft.standNames[selectedStand]} onChange={event => updateStandSetting("standNames", selectedStand, event.target.value)} /></label>
          <button type="button" className="button button-secondary" onClick={() => { const side = selectedStand; change("groundLayout", { ...draft.groundLayout!, stands: { ...draft.groundLayout!.stands, [side]: false } }); setSelectedStand(null); }}>Remove Stand</button>
        </> : <p className="muted">Place the pitch, then add each stand using the direction buttons.</p>}
        <label>Stadium Name<input className="field-input" value={draft.name} maxLength={42} onChange={event => change("name", event.target.value)} /></label>
        <div className="approval-row"><span>Estimated Cost</span><strong>{MONEY(cost)}</strong></div>
        <button type="button" className="button button-primary" disabled={!newStadiumSiteSide || !draft.groundLayout || !groundIsBuildable(draft.groundLayout) || Boolean(stadium.project)} onClick={build}>Submit Build Plan</button>
        <button type="button" className="button button-secondary" onClick={returnToCurrentStadium}>Return To Current Ground</button>
        {message && <p role="status">{message}</p>}
      </section> : <section className="architect-controls" data-active-tool={activeUpgradeTool ?? "closed"}><nav className="facility-upgrade-toolbar" aria-label="Upgrade tools. Select a category again to close its panel."><span>UPGRADE</span>{UPGRADE_TOOLS.map(({ id, label, icon: Icon }) => <button type="button" key={id} className={activeUpgradeTool === id ? "active" : ""} aria-pressed={activeUpgradeTool === id} aria-expanded={activeUpgradeTool === id} onClick={() => goToUpgrade(id)}><Icon size={16} /><span>{label}</span></button>)}</nav><div className="architect-control-content"><div id="upgrade-stands" className={`panel card-pad rich-controls architect-tool-section ${activeUpgradeTool === "stands" ? "is-active" : ""}`}>
        <div className="control-card-head"><div><p className="eyebrow">STAND DESIGN LIBRARY</p><h2>Build each side of the bowl</h2><small className="stand-live-note">Choose a stand, compare designs and add tiers with the + control. The 3D ground previews every change before the project goes to the board.</small></div><Building2 size={17} /></div>
        <div className="stadium-blueprint-picker">
          <label>Stadium blueprint<select className="field-select" value={familyChoice} onChange={event => setFamilyChoice(event.target.value)}>{STADIUM_FAMILIES.map(family => <option key={family.name}>{family.name}</option>)}</select></label>
          <small>{STADIUM_FAMILY_DESCRIPTIONS[familyChoice]}</small>
          <div><button type="button" className="button button-secondary button-small" onClick={previewFamily}>Preview blueprint</button>
            {beforeFamily && <button type="button" className="button button-secondary button-small" onClick={undoFamily}>Undo blueprint</button>}</div>
        </div>
        <div className="stand-library-actions"><div><span>{changed ? "CURRENT BUILD PLAN" : "READY TO DESIGN"}</span><strong>{changed ? MONEY(cost) : "Design the selected stand"}</strong><small>{changed ? `${duration} weeks · capacity ${capacity.toLocaleString("en-GB")}` : "Adjust the selected stand or compare designs. Changes need board approval."}</small></div><button type="button" className={`button ${changed ? "button-primary" : "button-secondary"} button-small`} onClick={changed ? build : () => { const side = selectedStand ?? "north"; setSelectedStand(side); setEditorLayout("gallery"); setEditingStand(null); setPickerSide(side); }} disabled={changed && Boolean(stadium.project)}>{stadium.project ? "Construction in progress" : changed ? "Submit build plan" : "Compare designs"}<Building2 size={14} /></button></div>
        {changed && <div className="facility-project-comparison" aria-label="Project before and after">
          <div><small>Current Ground</small><strong>{stadium.capacity.toLocaleString("en-GB")} seats</strong></div>
          <div><small>Proposed Ground</small><strong>{capacity.toLocaleString("en-GB")} seats</strong></div>
          <div><small>Estimated Construction</small><strong>{duration} weeks</strong></div>
        </div>}<label className="field-label" htmlFor="rich-roof">Apply one roof to all stands</label><select id="rich-roof" className="field-select" value={roofSelection} onChange={(event) => changeEveryRoof(event.target.value as Roof)}>{roofSelection === "Mixed roofs" && <option disabled>Mixed roofs</option>}{ROOF_OPTIONS.map((roof) => <option key={roof}>{roof}</option>)}</select>
        <div className="stand-editor-layout-picker" role="group" aria-label="Stand editor layout"><span>Editor layout</span><button type="button" aria-pressed={editorLayout === "workbench"} onClick={() => { setEditorLayout("workbench"); setPickerSide(null); setEditingStand(selectedStand ?? "north"); }}>Workbench · controls first</button><button type="button" aria-pressed={editorLayout === "gallery"} onClick={() => { const side = selectedStand ?? "north"; setEditorLayout("gallery"); setSelectedStand(side); setPickerSide(side); setEditingStand(null); }}>Gallery · designs first</button></div><div className="stand-tier-list" data-editor-layout={editorLayout}><nav className="stand-editor-navigation" aria-label="Choose stand to edit">{SIDES.filter(side => !newStadiumMode || draft.groundLayout?.stands[side.id]).map(side => <button type="button" key={side.id} aria-pressed={(selectedStand ?? (newStadiumMode ? null : "north")) === side.id} onClick={() => { setSelectedStand(side.id); setEditingStand(editorLayout === "workbench" ? side.id : null); setPickerSide(editorLayout === "gallery" ? side.id : null); }}><small>{side.label}</small><strong>{draft.standNames[side.id]}</strong><span>{tiers[side.id]} tier{tiers[side.id] === 1 ? "" : "s"}</span></button>)}</nav>{SIDES.filter(side => side.id === (selectedStand ?? (newStadiumMode ? null : "north"))).map((side) => {
          const designId = draft.standDesigns[side.id];
          const design = getStandDesign(designId);
          const sideRoof = draft.standRoofs[side.id];
          const suites = draft.executiveBoxesBySide[side.id];
          const open = pickerSide === side.id;
          const detailsOpen = editingStand === side.id;
          const selected = (selectedStand ?? (newStadiumMode ? null : "north")) === side.id;
          return <article hidden={newStadiumMode && !draft.groundLayout?.stands[side.id]} id={`stand-design-${side.id}`} className={`stand-design-card ground-stand-card ${open ? "picker-open" : ""} ${selected ? "stand-selected" : ""}`} key={side.id}>
            <div className="stand-option-main stand-editor-head">
              <button type="button" className="ground-stand-select" aria-label={`Select ${draft.standNames[side.id]} to choose a design and upgrade`} aria-pressed={selected} onClick={() => selectStand(side.id)}>
                <span className="ground-stand-select-art" aria-hidden="true"><StandProfileArt designId={designId} tiers={tiers[side.id]} color={draft.standSeatColors[side.id]} className="ground-stand-select-svg" /></span>
                <span className="ground-stand-select-copy"><span>{side.label}</span><strong>{draft.standNames[side.id]}</strong><small>{design.name} · {tiers[side.id]} tier{tiers[side.id] === 1 ? "" : "s"}</small>{selected && <small>{sideRoof}</small>}</span>
              </button>
              {selected && <div className="stand-editor-actions">
                <div className="stand-editor-action-label">Stand height</div>
                <div className="stepper stand-tier-stepper"><button type="button" aria-label={`Reduce ${side.label} tier`} disabled={tiers[side.id] <= 1} onClick={() => updateSideTier(side.id, -1)}>−</button><span aria-live="polite">Tier {tiers[side.id]} of {getStandMaxTiers(draft.standDesigns[side.id])}</span><button type="button" className="stand-add-tier" aria-label={`Add a tier to the ${side.label}`} disabled={tiers[side.id] >= getStandMaxTiers(draft.standDesigns[side.id])} onClick={() => updateSideTier(side.id, 1)}>+ Add tier</button></div>
                <label className="stand-capacity-input">Stand capacity<input className="field-input" type="number" min={0} max={MAX_STAND_CAPACITY} step={100} value={standSeats[side.id]} onChange={event => setStandCapacity(side.id, Number(event.target.value))} /></label>
                <div className="stand-editor-buttons"><button type="button" className="button button-secondary button-small stand-change-button" aria-expanded={open} onClick={() => { setSelectedStand(side.id); setEditingStand(null); setPickerSide(open ? null : side.id); }}>{open ? "Close designs" : "Choose design"}</button><button type="button" className="button button-secondary button-small stand-details-button" aria-expanded={detailsOpen} onClick={() => { setSelectedStand(side.id); setPickerSide(null); setEditingStand(detailsOpen ? null : side.id); }}>{detailsOpen ? "Close details" : "Edit details"}</button></div>
              </div>}
            </div>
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
        {selectedStand && <div className="stand-seat-palette" role="group" aria-label="Seating colour">
          <label>Stand seating colour <select className="field-select" value={selectedStand} onChange={event => setSelectedStand(event.target.value as StandSide)}>{SIDES.map(side => <option key={side.id} value={side.id}>{side.label}</option>)}</select></label>
          <div>{seatColorOptions.map(option => <button type="button" key={option.value} title={option.label} aria-label={`${option.label} seating`} aria-pressed={draft.standSeatColors[selectedStand].toLowerCase() === option.value.toLowerCase()} style={{ "--seat-swatch": option.value } as CSSProperties} onClick={() => updateStandSetting("standSeatColors", selectedStand, option.value)} />)}</div>
          <small>{seatColorOptions.find(option => option.value.toLowerCase() === draft.standSeatColors[selectedStand].toLowerCase())?.label ?? "Custom colour"}</small>
        </div>}
        <p className="stand-box-income-note">{draft.boxes} executive boxes · about {MONEY(nextIncomePerExecutiveSuite)} per suite at each home match. Choose the stand where they belong above.</p>
      </div>
      <div id="upgrade-pitch" className={`panel card-pad rich-controls architect-tool-section ${activeUpgradeTool === "pitch" ? "is-active" : ""}`}><div className="control-card-head"><div><p className="eyebrow">PITCH & MAINTENANCE</p><h2>Keep the surface match-ready</h2></div><Wrench size={17} /></div>
        <label className="field-label">Playing surface<select className="field-select" value={draft.pitchSurface} onChange={(event) => change("pitchSurface", event.target.value as Draft["pitchSurface"])}><option>Natural grass</option><option>Hybrid 5G</option></select></label>
        <label className="field-label">Pitch quality<select className="field-select" value={draft.pitchQuality} onChange={(event) => change("pitchQuality", Number(event.target.value))}>{[1, 2, 3, 4, 5].map((level) => <option key={level} value={level}>{level} · {level < 3 ? "Needs work" : level === 3 ? "Reliable" : "Premier"}</option>)}</select></label>
        <label className="field-label">Drainage<select className="field-select" value={draft.drainage} onChange={(event) => change("drainage", Number(event.target.value))}>{[20, 40, 55, 60, 80, 100].map((level) => <option key={level} value={level}>{level}% capacity</option>)}</select></label>
        <label className="facility-check checked"><input type="checkbox" checked={draft.underfloorHeating} onChange={(event) => change("underfloorHeating", event.target.checked)} /><span><strong>Underfloor heating</strong><small>Protect the pitch during cold weather</small></span></label>
        <div className="pitch-relay-row"><span><strong>Current condition</strong><small>{Math.round(draft.pitchCondition)}% · Relay restores the playing surface</small></span><button className="button button-secondary button-small" disabled={draft.pitchCondition >= 100} onClick={() => change("pitchCondition", 100)}>Relay pitch</button></div>
      </div>
      <div id="upgrade-youth" className={`panel card-pad rich-controls architect-tool-section ${activeUpgradeTool === "youth" ? "is-active" : ""}`}><div className="control-card-head"><div><p className="eyebrow">YOUTH TEAM & FACILITIES</p><h2>Build the player pathway</h2><small className="stand-live-note">Plan training, academy and medical buildings here. Select a purchased plot in Design & place to preview the facility.</small></div><GraduationCap size={17} /></div>
        <div className="program-facility-list">{PROGRAM_FACILITIES.map(({ key, name, detail, icon: Icon }) => {
          const level = club[key];
          const price = getClubFacilityUpgradeCost(level, key);
          return <article className="program-facility-row" key={key}><span className="facility-icon"><Icon size={17} /></span><div className="program-facility-copy"><strong>{name}</strong><small>{detail}</small><span className="facility-level-track" role="progressbar" aria-label={`${name} level`} aria-valuemin={0} aria-valuemax={20} aria-valuenow={level}><i style={{ width: `${Math.min(100, level / 20 * 100)}%` }} /></span></div><div className="facility-level"><strong>{level}<small> / 20</small></strong><small>LEVEL</small></div><button type="button" className="facility-upgrade" disabled={level >= 20} onClick={() => investInProgram(key)}>{level >= 20 ? "MAX LEVEL" : `Improve · ${MONEY(price)}`}</button></article>;
        })}</div>
        <div className="facility-group-heading development-group-heading"><span><strong>Campus buildings & pitches</strong><small>Choose a style and site; projects use the same board approval and construction budget.</small></span><span>BUILDINGS · SIZE · SITE</span></div>
        <div className="facility-level-list">{renderFacilityEntries("development", "development")}</div>
      </div>
      <div id="upgrade-land" className={`panel card-pad rich-controls architect-tool-section ${activeUpgradeTool === "land" ? "is-active" : ""}`}><div className="control-card-head"><div><p className="eyebrow">LAND · REGENERATION · DEVELOPMENT</p><h2>Land & campus estate</h2><small className="stand-live-note">Plots are reserved beyond the existing neighborhood. No homes, businesses, stations or current club buildings are demolished.</small></div><Building2 size={17} /></div><div className="site-land-location"><MapPinned size={14} /><span>{draft.siteSetting ?? "Suburban campus"} · {club.city}</span><small>Plot boundaries avoid the local streets, buildings and water; access works stay outside existing housing.</small></div><div className="new-stadium-plan-card"><div><span>NEW GROUND OPTION</span><strong>{newStadiumMode ? "Designing a new stadium" : "Build a new stadium"}</strong><small>{newStadiumMode ? "Design a full-size ground on its own blank plot. The current stadium stays open while construction is under way." : "Request Build New Stadium approval in Board Requests to unlock the design. Existing houses, roads and buildings remain untouched."}</small></div><button type="button" className={`button button-small ${newStadiumMode ? "button-secondary" : "button-primary"}`} disabled={Boolean(stadium.project) || (!newStadiumMode && !hasNewStadiumApproval(club))} onClick={newStadiumMode ? returnToCurrentStadium : startNewStadiumDesign}>{newStadiumMode ? "Return to current ground" : "Start new stadium design"}</button></div>{newStadiumMode && <div className="new-stadium-name-field"><label htmlFor="new-stadium-name">Name the new ground</label><input id="new-stadium-name" className="field-input" value={draft.name} maxLength={42} onChange={(event) => change("name", event.target.value)} placeholder={`${club.city} Stadium`} /><small>Choose the empty site in the preview before you send the plan to the board.</small></div>}<div className="site-land-grid">{STADIUM_LAND_SIDES.map((side) => {
        const owned = stadium.acquiredLand?.includes(side.id) ?? false;
        const planned = draft.acquiredLand?.includes(side.id) ?? false;
        const price = siteParcelAcquisitionCost(stadium.siteSetting, side.id, stadium.capacity);
        const selectedForNewGround = newStadiumMode && newStadiumSiteSide === side.id;
        return <article className={`site-land-card ${owned ? "owned" : planned ? "planned" : ""} ${selectedForNewGround ? "new-ground-selected" : ""}`} key={side.id}><div className={`site-parcel-art site-parcel-${side.id} ${owned || planned ? "site-parcel-reserved" : ""}`} aria-hidden="true"><span /><i /></div><div className="site-land-copy"><span className="site-land-district">{side.district}</span><strong>{side.label} vacant plot</strong><small>{owned ? "Owned land · available for club development" : planned ? stadium.project ? "Vacant site purchase is under way · no buildings are removed" : "Empty site preview · existing neighborhood stays untouched" : "Undeveloped land beyond the occupied streets"}</small><b>{selectedForNewGround ? "NEW STADIUM SITE" : owned ? "CLUB OWNED" : planned ? stadium.project ? "IN CONSTRUCTION" : `PROPOSED · ${MONEY(price)}` : MONEY(price)}</b></div>{owned && !newStadiumMode && <button type="button" className="button button-small button-secondary" onClick={() => focusLand(side.id)}>View plot</button>}<button type="button" className={`button button-small ${planned || selectedForNewGround ? "button-secondary" : "button-primary"}`} disabled={Boolean(stadium.project) || (!newStadiumMode && owned)} aria-pressed={newStadiumMode ? selectedForNewGround : planned || owned} onClick={() => toggleLandAcquisition(side.id)}>{newStadiumMode ? selectedForNewGround ? "Selected site" : "Choose this site" : owned ? "Owned" : "Purchase plot"}</button></article>;
      })}</div>{!newStadiumMode && Boolean(stadium.acquiredLand?.length) && <div className="land-development-picker"><label>Choose a facility to develop<select className="field-select" value={landFacility} onChange={event => setLandFacility(event.target.value as StadiumFacilityKey)}>{LEVEL_FACILITIES.filter(item => item.asset).map(item => <option key={item.asset} value={item.asset}>{item.name}</option>)}</select></label><div>{stadium.acquiredLand?.filter(side => side !== stadium.groundSite).map(side => <button key={side} type="button" className="button button-secondary button-small" disabled={Boolean(placementDecision || stadium.project)} onClick={() => developOwnedPlot(side)}>Plan on {side}</button>)}</div><small>Placement is a preview. Confirm the location, then submit the construction plan.</small></div>}<button type="button" className="button button-secondary button-small" onClick={() => focusLand(null)}>Return to stadium view</button><p className="site-land-note">New plots are separate, empty sites reserved for future club facilities or a stadium build. Existing homes, businesses and transport links remain untouched.</p></div>
      <div id="upgrade-transport" className={`panel card-pad rich-controls architect-tool-section ${activeUpgradeTool === "transport" ? "is-active" : ""}`}><div className="control-card-head"><div><p className="eyebrow">TRANSPORT</p><h2>Connect the ground</h2><small className="stand-live-note">Place parking, road links and rail or coach access around the stadium. Choose the scale and see its cost before approval.</small></div><MapPinned size={17} /></div><div className="facility-level-list">{renderFacilityEntries("commercial", "transport")}</div></div>
      <div id="upgrade-commercial" className={`panel card-pad rich-controls architect-tool-section ${activeUpgradeTool === "commercial" ? "is-active" : ""}`}><div className="control-card-head"><div><p className="eyebrow">COMMERCIAL & OPERATIONS</p><h2>Build matchday income</h2><small className="stand-live-note">Add superstores, restaurants, hotels and other club operations. The preview, cost and estimated home-match income update with your plan.</small></div><Store size={17} /></div><div className="facility-level-list">{renderFacilityEntries("commercial", "commercial")}</div></div>
      <div className="approval-card rich-approval"><div className="approval-row"><span>Estimated project cost</span><strong>{changed ? MONEY(cost) : "No changes"}</strong></div><div className="approval-row"><span>Construction time</span><strong>{changed ? `${duration} weeks` : "—"}</strong></div><div className="approval-row"><span>Board approval</span><strong className={club.boardTrust >= 35 ? "approval-yes" : "approval-no"}>{club.boardTrust >= 35 ? `${club.boardTrust}% · Eligible` : `${club.boardTrust}% · Need 35%`}</strong></div>
        {changed && <><div className="approval-row"><span>Deposit due now</span><strong className={funding.canCommission ? "approval-yes" : "approval-no"}>{MONEY(funding.deposit)}</strong></div><div className="approval-row"><span>Later milestones</span><strong>{MONEY(funding.remaining)}</strong></div><small>{funding.canCommission ? "Deposit funded. Work pauses if a later payment cannot be met." : `Deposit shortfall · ${MONEY(funding.shortfall)}`}</small></>}
        {stadium.project && <div className="construction-progress"><div className="construction-label"><span><Wrench size={14} /> {stadium.project.name}</span><strong>{stadium.project.weeksLeft} weeks left</strong></div><div className="progress-track"><span style={{ width: `${Math.max(4, 100 * (stadium.project.progressDays ?? ((stadium.project.totalWeeks ?? stadium.project.weeksLeft) - stadium.project.weeksLeft) * 7) / Math.max((stadium.project.totalWeeks ?? stadium.project.weeksLeft) * 7, 1))}%` }} /></div><small>Work continues over season breaks until the project is complete.</small><small>Estimated milestones</small>{constructionSeatClosures(stadium) > 0 && <small>{constructionSeatClosures(stadium).toLocaleString("en-GB")} seats temporarily closed · matchday capacity reduced</small>}{getConstructionTimeline(stadium.project, stadium.project.totalWeeks)?.map(phase => <div key={phase.name} className="construction-phase"><span>{phase.name}</span> · <strong>{phase.status}</strong></div>)}</div>}
        {message && <p className="approval-message" role="status">{message}</p>}<button className="button button-primary button-wide" onClick={build} disabled={!changed || Boolean(stadium.project)}>{stadium.project ? "Construction in progress" : changed ? "Submit plan for board approval" : "Blueprint up to date"}<Building2 size={15} /></button>
      </div></div></section>}
    </div>
  </div>;
}
