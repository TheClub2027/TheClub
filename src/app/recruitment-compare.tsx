"use client";
import { getRecruitmentComparison, squadWeaknessRecommendations } from "@/lib/recruitment-comparison";
import type { Career } from "@/lib/game";

export default function RecruitmentCompare({ career, ids, remove, open }: { career: Career; ids: string[]; remove: (id: string) => void; open: (id: string) => void }) {
  const players = getRecruitmentComparison(career, ids);
  const recommendations = squadWeaknessRecommendations(career, ids);
  if (!players.length) return null;
  return <section className="panel card-pad" aria-label="Player comparison"><h2>Player Comparison</h2><p>Compare up to four players using your available evidence. Unknown information stays blank.</p>
    {recommendations.length > 0 && <aside><h3>Squad Needs</h3>{recommendations.map(r => <p key={r.id}><button className="text-button" onClick={() => open(r.id)}>{r.name}</button> · {r.position} · {r.reason} · {r.depth} squad options</p>)}</aside>}
    <div style={{overflowX:"auto"}}><table className="transfer-table"><thead><tr><th>Evidence</th>{players.map(p => <th key={p.id}><button className="text-button" onClick={() => open(p.id)}>{p.name}</button><br/><button className="text-button" onClick={() => remove(p.id)}>Remove</button></th>)}</tr></thead>
    <tbody>{([
      ["Position", (p: typeof players[number]) => p.position], ["Age", p => p.age], ["Ability", p => p.ability ?? "Unknown"],
      ["Development", p => p.outlook], ["Report age", p => p.reportAge], ["Estimated ability range", p => p.abilityRange], ["Confidence", p => p.confidence === null ? "Unknown" : p.confidence + "%"],
      ["Value", p => p.value === null ? "Unknown" : "£" + p.value.toLocaleString("en-GB")],
      ["Weekly wage", p => p.wage === null ? "Unknown" : "£" + p.wage.toLocaleString("en-GB")],
      ["Injury outlook", p => p.injury], ["Strengths", p => p.strengths.join(", ") || "Unknown"],
      ["Areas to improve", p => p.weaknesses.join(", ") || "Unknown"],
      ["Role attributes", p => p.role], ["Role attribute average", p => p.roleFit ?? "Unknown"],
      ["Tactical assessment", p => p.fitAdvice],
      ["Club tactical identity", p => p.tacticalStyle], ["Succession", p => p.succession],
      ["Recent minutes-qualified matches", p => p.sample], ["Recent goals per 90", p => p.goalsPer90 ?? "Unknown"],
      ["Average opponent reputation", p => p.oppositionAverage ?? "Unknown"], ["Recorded injury incidents", p => p.injuryMatches ?? "Unknown"],
      ["Versus squad positional average", p => p.squadDifference === null ? "Unknown" : (p.squadDifference > 0 ? "+" : "") + p.squadDifference],
      ["Season appearances", p => p.stats?.appearances ?? "Unknown"], ["Season goals", p => p.stats?.goals ?? "Unknown"],
      ["Goals in last five recorded games", p => p.history.length && p.history.every(h => h.goals !== null) ? p.history.reduce((n,h) => n + (h.goals ?? 0), 0) : "Unknown"],
      ...[...new Set(players.flatMap(p => Object.keys(p.attributes ?? {})))].sort().map(key => [key, (p: typeof players[number]) => (p.attributes as Record<string, number | undefined> | undefined)?.[key] ?? "Unknown"] as [string, (p: typeof players[number]) => string | number]),
    ] as [string, (p: typeof players[number]) => string | number][]).map(([label, read]) => <tr key={label}><th>{label}</th>{players.map(p => <td key={p.id}>{read(p)}</td>)}</tr>)}</tbody></table></div>
  </section>;
}
