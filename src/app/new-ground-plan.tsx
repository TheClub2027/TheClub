"use client";

import { groundPitchPosition, groundStandPosition, GROUND_SIDES } from "@/lib/new-stadium-layout";
import type { NewGroundLayout } from "@/lib/new-stadium-layout";
import type { StandSide } from "@/lib/stadium-designs";
import type { Club, StandTiers } from "@/lib/game";
import { getNewGroundMainStand } from "@/lib/new-stadium-main-stand";
import { ClubCrestArt } from "./club-crest";

type Props = {
  club: Club; layout: NewGroundLayout; placingPitch: boolean; selected: StandSide | null; tiers: StandTiers;
  onPitch: (position: ReturnType<typeof groundPitchPosition>) => void;
  onStand: (side: StandSide) => void;
};

/** The plan uses the same metre coordinates and stand dimensions as the 3D site. */
export default function NewGroundPlan({ club, layout, placingPitch, selected, tiers, onPitch, onStand }: Props) {
  const pitch = layout.pitch;
  const mainStand = getNewGroundMainStand(layout, tiers);
  return <div className="new-ground-plan">
    <svg viewBox="-125 -95 250 190" role="img" aria-label="Empty stadium site plan"
      onClick={event => {
        if (!placingPitch) return;
        const svg = event.currentTarget, matrix = svg.getScreenCTM();
        if (!matrix) return;
        const point = svg.createSVGPoint();
        point.x = event.clientX; point.y = event.clientY;
        const local = point.matrixTransform(matrix.inverse());
        onPitch(groundPitchPosition(local.x, local.y));
      }}>
      <rect x="-125" y="-95" width="250" height="190" fill="#a9b7a7" stroke="#788b7c" />
      <path d="M-125 0H125 M0 -95V95" stroke="#8d9c91" strokeWidth=".5" strokeDasharray="3 3" />
      {pitch ? <g transform={`translate(${pitch.x} ${pitch.z})`}>
        <rect x="-58" y="-39" width="116" height="78" fill="#a6a899" />
        <rect x="-52.5" y="-34" width="105" height="68" fill="#48854b" stroke="#e6efd9" strokeWidth=".35" />
        <path d="M0 -34V34 M-52.5 -20.16h16.5v40.32h-16.5 M52.5 -20.16H36v40.32h16.5 M-52.5 -9.16h5.5v18.32h-5.5 M52.5 -9.16H47v18.32h5.5" stroke="#e6efd9" strokeWidth=".35" fill="none" />
        <circle r="9.15" fill="none" stroke="#e6efd9" strokeWidth=".35" />
        {GROUND_SIDES.filter(side => layout.stands[side]).map(side => {
          const p = groundStandPosition(side, 15 + (tiers[side] - 1) * 7);
          return <g key={side}>
            <rect x={p.x - p.width / 2} y={p.z - p.depth / 2} width={p.width} height={p.depth}
              rx="1" fill={selected === side ? "#d9af43" : "#516778"} />
            {side === mainStand && <svg x={p.x - 2.5} y={p.z - 2.65} width="5" height="5.3" viewBox="0 0 128 136" pointerEvents="none"><ClubCrestArt club={club} /></svg>}
          </g>;
        })}
      </g> : <text x="0" y="2" textAnchor="middle" fill="#243a30" fontSize="5">Vacant site</text>}
    </svg>
    <small>{placingPitch ? "Tap the site to place the pitch." : "Site plan · use the controls to build."}</small>
    {pitch && <div className="stadium-mobile-view">{GROUND_SIDES.map(side => <button type="button" key={side} disabled={!layout.stands[side]} aria-pressed={selected === side} onClick={() => onStand(side)}>{side[0].toUpperCase() + side.slice(1)}</button>)}</div>}
  </div>;
}

