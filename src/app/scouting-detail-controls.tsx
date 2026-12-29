"use client";

import { useState } from "react";
import { getScoutingAssignment, getScoutingReport, getClub, getScoutingBudget, getScoutingCost, scoutPlayer } from "@/lib/game";
import type { Career } from "@/lib/game";
import type { ScoutingDetail } from "@/lib/scouting-estimates";

export default function ScoutingDetailControls({ career, playerId, repeat, setCareer }: {
  career: Career; playerId: string; repeat: boolean; setCareer: (career: Career) => void;
}) {
  const [detail, setDetail] = useState<ScoutingDetail>("Standard");
  const cost = getScoutingCost(career, playerId, repeat, detail);
  const included = !cost && !getScoutingAssignment(career, playerId) && (repeat || !getScoutingReport(career, playerId));
  const affordable = included || cost <= getScoutingBudget(career) && cost <= getClub(career).balance;
  return <div className="scouting-detail-controls">
    <label>Assessment depth<select value={detail} onChange={event => setDetail(event.target.value as ScoutingDetail)}>
      <option>Standard</option><option>Comprehensive</option>
    </select></label>
    <small>{detail === "Comprehensive" ? "Additional observation time and a higher-confidence report." : "A shorter assessment for an initial view."}</small>
    <button type="button" className="button button-secondary button-small" disabled={!affordable || (!cost && !included)} onClick={() => {
      const next = scoutPlayer(career, playerId, repeat, detail);
      if (next !== career) setCareer(next);
    }}>{included ? "Assign club scout · Included" : "Commission · £" + cost.toLocaleString("en-GB")}</button>
  </div>;
}
