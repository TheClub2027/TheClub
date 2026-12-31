"use client";
import { useMemo, useState } from "react";
import { getEuropeanCoefficients, type Career } from "@/lib/game";

export default function EuropeanCoefficients({ career }: { career: Career }) {
  const [open, setOpen] = useState(false);
  const rows = useMemo(() => open ? getEuropeanCoefficients(career) : [], [career, open]);
  return <details className="panel card-pad" aria-label="European country coefficients" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>European Country Coefficient Rankings</summary>
    <p>Five-season totals from the Champions Cup, Continental Shield and Conference Cup. Match wins earn two points, draws one, and knockout progression and titles earn bonuses. Each season is divided by the number of participating clubs. Higher-ranked associations can earn more qualifying places next season, up to four.</p>
    <div className="coefficient-table-wrap" style={{ overflowX: "auto" }}><table className="squad-roster-table" style={{ width: "100%", minWidth: 540 }}><thead><tr><th>Rank</th><th>Country</th>{Array.from({length:5}, (_,i) => <th key={i}>Season {career.season-i}</th>)}<th>Total</th></tr></thead>
      <tbody>{rows.map((row, index) => <tr key={row.country}><td>{index+1}</td><td>{row.country}</td>{Array.from({length:5}, (_,i) => <td key={i}>{row.seasons.find(s => s.season === career.season-i)?.points.toFixed(3) ?? "—"}</td>)}<td><strong>{row.total.toFixed(3)}</strong></td></tr>)}</tbody></table></div>
    {open && !rows.length && <p>Rankings will appear once European club matches are recorded.</p>}
  </details>;
}
