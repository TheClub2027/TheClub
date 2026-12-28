"use client";
import { clearOfIllustratedStadiumRoads } from "@/lib/stadium-tree-clearance";

import { useEffect, useState, type MouseEvent } from "react";
import type { Club } from "@/lib/game";
import type { StandSide } from "@/lib/stadium-designs";
import type { StadiumFacilityKey } from "@/lib/stadium-facilities";
import type { Draft } from "./stadium-architect";
import { StadiumDistrictBackdrop, StadiumSignageOverlay } from "./stadium-svg-details";

type Props = {
  club: Club;
  draft: Draft;
  selectedStand: StandSide | null;
  onSelectStand: (side: StandSide) => void;
  placementFacility: StadiumFacilityKey | null;
  onPlaceFacility: (key: StadiumFacilityKey, position: { x: number; z: number }) => void;
  zoomCommand?: { direction: "in" | "out"; sequence: number };
};

function colour(hex: string, hueShift = 0, minSaturation = 0.68, minLightness = 0.42, maxLightness = 0.63) {
  const match = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(hex);
  const [r, g, b] = match ? match.slice(1).map((value) => parseInt(value, 16) / 255) : [0.18, 0.42, 0.32];
  const high = Math.max(r, g, b);
  const low = Math.min(r, g, b);
  const lightness = (high + low) / 2;
  const delta = high - low;
  let hue = 0;
  if (delta) hue = high === r ? ((g - b) / delta) % 6 : high === g ? (b - r) / delta + 2 : (r - g) / delta + 4;
  hue = (hue * 60 + hueShift + 360) % 360;
  const saturation = delta ? delta / (1 - Math.abs(2 * lightness - 1)) : 0;
  return `hsl(${Math.round(hue)} ${Math.round(Math.max(minSaturation, saturation) * 100)}% ${Math.round(Math.max(minLightness, Math.min(maxLightness, lightness)) * 100)}%)`;
}

export default function StadiumScenePreview({ club, draft, selectedStand, onSelectStand, placementFacility, onPlaceFacility, zoomCommand }: Props) {
  const [zoom, setZoom] = useState(1);
  useEffect(() => {
    if (zoomCommand) setZoom(value => Math.max(1, Math.min(2, value + (zoomCommand.direction === "in" ? .25 : -.25))));
  }, [zoomCommand]);
  const primary = colour(club.colors?.[0] ?? "#315c49");
  const accent = colour(club.colors?.[1] ?? "#d9e993", 0, 0.7, 0.54, 0.78);
  const site = draft.siteSetting ?? club.stadium.siteSetting ?? "Suburban campus";
  const facadeColours: Record<string, string> = { "Brick & stone": "#9a6d4e", "Curtain glass": "#71979a", "Ribbed metal": "#78817d", "Exposed concrete": "#888a81", "Open terrace": "#685a49" };
  const stand = (side: StandSide, points: string, x: number, y: number) => <g
    key={side}
    className={`stadium-fallback-stand ${selectedStand === side ? "selected" : ""}`}
    pointerEvents="none"
  >
    <polygon points={points} fill={draft.standSeatColors[side] ?? "url(#scene-poster-seats)"} stroke={facadeColours[draft.standFacades[side]] ?? "#78817d"} strokeWidth="7" />
    <polygon points={points} fill="none" stroke={selectedStand === side ? accent : "#e6ead8"} strokeWidth={selectedStand === side ? 5 : 2} />
    <path d={side === "north" || side === "south" ? `M${x - 104} ${y - 5}h208 M${x - 102} ${y + 2}h204 M${x - 98} ${y + 9}h196` : `M${x - 5} ${y - 32}v64 M${x + 2} ${y - 29}v58 M${x + 9} ${y - 25}v50`} fill="none" stroke={accent} strokeOpacity=".82" strokeWidth="2" />
    <text x={x} y={y + 4} textAnchor="middle">{side.toUpperCase()} · {draft.standTiers[side]} TIER</text>
  </g>;
  const place = (event: MouseEvent<SVGSVGElement>) => {
    if (!placementFacility) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    onPlaceFacility(placementFacility, {
      x: Math.round(((event.clientX - bounds.left) / bounds.width - 0.5) * 360 / zoom),
      z: Math.round(((event.clientY - bounds.top) / bounds.height - 0.5) * 280 / zoom),
    });
  };

  return <div className="stadium-scene-fallback stadium-scene-preview-poster" aria-label="Club stadium preview">
    <svg viewBox={`${500 - 500 / zoom} ${300 - 300 / zoom} ${1000 / zoom} ${600 / zoom}`} role="group" aria-label={`${club.stadium.name} and the surrounding ${site.toLowerCase()}`} onClick={place}>
      <defs>
        <linearGradient id="scene-poster-sky" x2="0" y2="1"><stop stopColor="#79a5b7" /><stop offset=".48" stopColor="#c5d6c6" /><stop offset="1" stopColor="#e5d9ae" /></linearGradient>
        <linearGradient id="scene-poster-ground" x2="0" y2="1"><stop stopColor="#79a858" /><stop offset=".55" stopColor="#4f8a46" /><stop offset="1" stopColor="#28603d" /></linearGradient>
        <linearGradient id="scene-poster-facade" x2="0" y2="1"><stop stopColor="#8b8a7f" /><stop offset=".52" stopColor="#58645d" /><stop offset="1" stopColor="#253b35" /></linearGradient>
        <pattern id="scene-poster-seats" width="18" height="12" patternUnits="userSpaceOnUse"><rect width="18" height="12" fill={primary} /><path d="M0 2h18M0 7h18" stroke={accent} strokeWidth="3" /><path d="M6 0v12M14 0v12" stroke="#f5f0dc" strokeOpacity=".38" strokeWidth="1.2" /></pattern>
        <pattern id="scene-poster-turf" width="36" height="180" patternUnits="userSpaceOnUse"><rect width="18" height="180" fill="#a3ca70" opacity=".16" /></pattern>
        <filter id="scene-poster-shadow" x="-30%" y="-30%" width="160%" height="180%"><feDropShadow dx="0" dy="12" stdDeviation="12" floodColor="#102018" floodOpacity=".4" /></filter>
      </defs>
      <rect width="1000" height="600" fill="url(#scene-poster-sky)" />
      <path d="M0 370 170 326 283 385 418 330 602 386 767 323 1000 386v214H0Z" fill="url(#scene-poster-ground)" />
      <path d="M-30 469 345 285M-18 532 406 324M600 600 1040 387M-80 287 1040 536" fill="none" stroke="#3e4841" strokeWidth="33" opacity=".92" />
      <path d="M-30 469 345 285M-18 532 406 324M600 600 1040 387M-80 287 1040 536" fill="none" stroke="#e0d0a3" strokeWidth="2" strokeDasharray="13 13" opacity=".82" />
      <StadiumDistrictBackdrop club={club} site={site} accent={accent} />
      {Array.from({ length: site === "Parkland" || site === "Hillside green" ? 19 : 12 }, (_, index) => {
        const x = 24 + index * 66;
        const y = 440 + Math.sin(index * 2.1 + club.id.length) * 19;
        const scale = 0.78 + ((index * 7 + club.id.length) % 5) * 0.1;
        if (!clearOfIllustratedStadiumRoads(x, y, 13 * scale)) return null;
        return <g key={`tree-${index}`}><ellipse cx={x + 2} cy={y + 5} rx={10 * scale} ry={4 * scale} fill="#263b2c" opacity=".35" /><rect x={x - 2 * scale} y={y - 3 * scale} width={4 * scale} height={15 * scale} fill="#614d36" /><circle cx={x} cy={y - 9 * scale} r={13 * scale} fill={index % 2 ? "#477843" : "#71924d"} /><circle cx={x - 4 * scale} cy={y - 14 * scale} r={8 * scale} fill={index % 3 ? "#80a85a" : "#9db968"} /></g>;
      })}
      <path d="M127 375 500 176 873 375 500 548Z" fill="#323a37" opacity=".52" />
      <path d="M160 346 500 159 840 346 500 533Z" fill="#c4b58b" stroke="#f8f1da" strokeWidth="4" filter="url(#scene-poster-shadow)" />
      <path d="M180 332 500 506 820 332v34L500 545 180 366Z" fill="url(#scene-poster-facade)" stroke="#d7d5c1" strokeWidth="2" />
      <path d="M200 324 500 487 800 324 500 164Z" fill="#243c32" stroke="#f3edd8" strokeWidth="3" />
      <path d="M230 310 500 456 770 310 500 181Z" fill="url(#scene-poster-seats)" stroke="#d6e3d4" strokeWidth="3" />
      {stand("north", "255,295 500,185 745,295 690,315 500,228 310,315", 500, 272)}
      {stand("south", "255,320 310,300 500,387 690,300 745,320 500,435", 500, 366)}
      {stand("west", "255,295 310,315 310,370 255,345", 286, 326)}
      {stand("east", "745,295 690,315 690,370 745,345", 714, 326)}
      <path d="M500 250 650 315 500 395 350 315Z" fill="#2e8a4c" stroke="#eef3df" strokeWidth="2" />
      <path d="M500 250 650 315 500 395 350 315Z" fill="url(#scene-poster-turf)" />
      <path d="M500 250v145m-150-80h300m-205-44v89m110-89v89m-110-45a45 45 0 1 0 90 0a45 45 0 1 0 -90 0" fill="none" stroke="#f2f4df" strokeWidth="2.2" opacity=".94" />
      <path d="M183 329 500 156 817 329" fill="none" stroke={accent} strokeWidth="17" strokeLinecap="round" />
      <path d="M229 303 500 165 771 303" fill="none" stroke="#f0f0dc" strokeWidth="7" opacity=".9" />
      <path d="M458 187 500 164 542 187" fill="none" stroke={primary} strokeWidth="6" />
      <g stroke="#eef0d8" strokeWidth="3" fill="none"><path d="M330 258V130m0 0 26 8m284 120V130m0 0-26 8" /><path d="M324 130h20m270 0h20" /></g>
      <g fill="#fff3b2" opacity=".9"><path d="M320 126h20v7h-20zM604 126h20v7h-20z" /><path d="M322 122h16v-8h-16zM606 122h16v-8h-16z" /></g>
      <g transform="translate(70 428)"><rect width="132" height="70" rx="5" fill="#39443b" stroke="#d9d2b7" strokeWidth="3" /><path d="M10 20h112M10 35h112M10 50h112" stroke="#e4d8ad" strokeWidth="2" strokeDasharray="7 7" />{[20,52,84,112].map((x) => <rect key={x} x={x} y="5" width="12" height="8" rx="2" fill="#e7ebe0" />)}<text x="66" y="64" textAnchor="middle">CAR PARK</text></g>
      <g transform="translate(782 407)"><rect width="126" height="54" rx="3" fill="#946347" stroke="#eee0bd" strokeWidth="3" /><path d="M-5 5 63 -20 131 5Z" fill={primary} stroke="#eee0bd" strokeWidth="2" /><rect x="12" y="20" width="20" height="25" fill="#e0bd78" /><rect x="46" y="16" width="34" height="29" fill="#76a2a2" /><text x="63" y="50" textAnchor="middle">CLUB SHOP</text></g>
      <StadiumSignageOverlay club={club} draft={draft} primary={primary} accent={accent} />
      {/* Place touch targets above the pitch and decorative layers so taps reach the stand. */}
      {([
        ["north", "255,295 500,185 745,295 690,315 500,228 310,315"],
        ["south", "255,320 310,300 500,387 690,300 745,320 500,435"],
        ["west", "255,295 310,315 310,370 255,345"],
        ["east", "745,295 690,315 690,370 745,345"],
      ] as const).map(([side, points]) => <g key={side} role="button" tabIndex={0}
        aria-label={`Select ${side} stand`} aria-pressed={selectedStand === side}
        onClick={event => { event.stopPropagation(); onSelectStand(side); }}
        onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onSelectStand(side); } }}>
        <polygon points={points} fill="transparent" pointerEvents="all" />
      </g>)}
      <text x="500" y="579" textAnchor="middle" className="stadium-fallback-caption">{club.stadium.name} · {site} · {draft.capacity.toLocaleString("en-GB")} CAPACITY</text>
    </svg>
    <span className="stadium-fallback-status">Select a stand to see its name, seating and build options</span>
    <div className="stadium-preview-zoom" role="group" aria-label="Stadium zoom"><button type="button" aria-label="Zoom out" disabled={zoom <= 1} onClick={() => setZoom(value => Math.max(1, value - .25))}>−</button><span>{Math.round(zoom * 100)}%</span><button type="button" aria-label="Zoom in" disabled={zoom >= 2} onClick={() => setZoom(value => Math.min(2, value + .25))}>+</button></div>
  </div>;
}
