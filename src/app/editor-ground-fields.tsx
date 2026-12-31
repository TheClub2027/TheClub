"use client";

import type { Stadium } from "@/lib/game";
import { ROOF_OPTIONS } from "@/lib/game";
import { STAND_DESIGN_OPTIONS, STAND_FACADES, STAND_FRONTAGES, type StandSide } from "@/lib/stadium-designs";

export function EditorGroundFields({ stadium, onChange }: { stadium: Stadium; onChange: (stadium: Stadium) => void }) {
  const numbers = [
    ["tiers", "Maximum Tiers", 1, 4], ["boxes", "Executive Boxes", 0, 500],
    ["drainage", "Drainage", 0, 100], ["pitchCondition", "Pitch Condition", 0, 100],
    ["trainingCentreLevel", "Training Centre", 0, 20], ["academyCampusLevel", "Academy Campus", 0, 20],
    ["scoreboardLevel", "Scoreboard", 0, 5], ["securityLevel", "Security", 0, 5],
    ["ledBoardsLevel", "Advertising Boards", 0, 5], ["carParkLevel", "Car Park", 0, 5],
    ["superstoreLevel", "Superstore", 0, 5], ["restaurantLevel", "Restaurant", 0, 5],
    ["hotelLevel", "Hotel", 0, 5], ["concourseLevel", "Concourse", 0, 5],
  ] as const;
  const sides: StandSide[] = ["north", "east", "south", "west"];
  const patch = (fields: Partial<Stadium>) => onChange({ ...stadium, ...fields });
  return <details className="editor-attribute-details"><summary><strong>Stadium And Facilities</strong><span>Stands, pitch and infrastructure</span></summary>
    <div className="editor-form-grid">{numbers.map(([key, label, min, max]) => <label key={key}>{label}
      <input type="number" min={min} max={max} value={stadium[key] ?? min} onChange={e => patch({ [key]: Math.max(min, Math.min(max, Math.round(Number(e.target.value)))) })} />
    </label>)}
      <label>Roof<select value={stadium.roof} onChange={e => patch({ roof: e.target.value as Stadium["roof"] })}>{[...new Set([...ROOF_OPTIONS, "Retractable roof", "Wave canopy", "Glazed shell", "Lattice roof"])].map(roof => <option key={roof}>{roof}</option>)}</select></label>
      {(["standing", "seats", "corners", "carPark", "superstore", "restaurant", "hotel", "underfloorHeating"] as const).map(key => <label key={key}>{key.replace(/([A-Z])/g, " $1")}<input type="checkbox" checked={Boolean(stadium[key])} onChange={e => patch({ [key]: e.target.checked })} /></label>)}
    </div>
    <h3>Individual Stands</h3>
    <div className="editor-form-grid">{sides.map(side => <div className="editor-contract-fields" key={side}>
      <strong>{side[0].toUpperCase() + side.slice(1)} Stand</strong>
      <label>Name<input value={stadium.standNames?.[side] ?? ""} maxLength={60} onChange={e => patch({ standNames: { north: "", east: "", south: "", west: "", ...stadium.standNames, [side]: e.target.value } })} /></label>
      <label>Tiers<input type="number" min="1" max="4" value={stadium.standTiers?.[side] ?? stadium.tiers} onChange={e => patch({ standTiers: { north: stadium.tiers, east: stadium.tiers, south: stadium.tiers, west: stadium.tiers, ...stadium.standTiers, [side]: Math.max(1, Math.min(4, Math.round(Number(e.target.value)))) } })} /></label>
      <label>Design<select value={stadium.standDesigns?.[side] ?? "compact-terrace"} onChange={e => patch({ standDesigns: { north: "compact-terrace", east: "compact-terrace", south: "compact-terrace", west: "compact-terrace", ...stadium.standDesigns, [side]: e.target.value } as Stadium["standDesigns"] })}>{STAND_DESIGN_OPTIONS.map(option => <option key={option.id} value={option.id}>{option.name}</option>)}</select></label>
      <label>Facade<select value={stadium.standFacades?.[side] ?? "Exposed concrete"} onChange={e => patch({ standFacades: { north: "Exposed concrete", east: "Exposed concrete", south: "Exposed concrete", west: "Exposed concrete", ...stadium.standFacades, [side]: e.target.value } as Stadium["standFacades"] })}>{STAND_FACADES.map(item => <option key={item}>{item}</option>)}</select></label>
      <label>Frontage<select value={stadium.standFrontages?.[side] ?? "None"} onChange={e => patch({ standFrontages: { north: "None", east: "None", south: "None", west: "None", ...stadium.standFrontages, [side]: e.target.value } as Stadium["standFrontages"] })}>{STAND_FRONTAGES.map(item => <option key={item}>{item}</option>)}</select></label>
      <label>Seat Colour<input type="color" value={stadium.standSeatColors?.[side] ?? "#267567"} onChange={e => patch({ standSeatColors: { north: "#267567", east: "#267567", south: "#267567", west: "#267567", ...stadium.standSeatColors, [side]: e.target.value } })} /></label>
    </div>)}</div>
  </details>;
}
