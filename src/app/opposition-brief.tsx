"use client";
import { useMemo, useState } from "react";
import { FORMATION_OPTIONS, type Career } from "@/lib/game";
import { applyReviewedMatchPlan, getNextMatchBrief, previewMatchPlan } from "@/lib/next-match-plan";
import "./opposition-brief.css";

export default function OppositionBrief({ career, setCareer }: { career: Career; setCareer: (c: Career) => void }) {
  const brief = useMemo(() => getNextMatchBrief(career), [career]);
  const [review, setReview] = useState(false);
  const [chosen, setChosen] = useState(career.formation);
  const preview = useMemo(() => brief && review ? previewMatchPlan(career, brief.style, chosen) : null, [career, brief, review, chosen]);
  if (!brief) return <section className="op-brief">No upcoming fixture scheduled.</section>;
  const f = brief.findings;
  const blocked = Boolean(career.activeMatch || career.unemployed || career.ownershipCareer);
  return <section className="op-brief" aria-label="Next opposition briefing">
    <header><div><small>OPPOSITION INTELLIGENCE · {brief.filed ? "FILED REPORT" : "PRELIMINARY BRIEF"}</small><h2>Next opponent · {brief.opponent.name}</h2></div><b>{brief.fixture.date}</b></header>
    <div className="op-brief-grid">
      <article><small>EXPECTED SETUP</small><strong>{f.opponentFormation} · {f.opponentStyle}</strong><p>{f.opponentConfidence}% estimated confidence · {f.opponentSampleSize} recent matches</p><p>{f.opponentPattern}</p></article>
      <article><small>PLAYERS TO WATCH</small>{f.opponentKeyPlayers?.length ? f.opponentKeyPlayers.slice(0,4).map(p=><p key={p.playerId}><b>{p.playerName}</b> · {p.goals} G / {p.assists} A</p>) : <p>No recent goal contributions recorded.</p>}<small>LIKELY PERSONNEL</small><p>{f.opponentObservedPlayers?.slice(0,4).map(p=>p.playerName).join(" · ") || "No saved starting lineups yet."}</p></article>
      <article><small>STAFF ASSESSMENT</small><p><b>Strength</b> · {f.opponentStrength}</p><p><b>Opening</b> · {f.opponentWeakness}</p><p>{brief.shapeRead}</p>{brief.lowerOutput.length > 0 && <p>Lower recent ratings: {brief.lowerOutput.map(p=>`${p.playerName} (${p.average}, ${p.matches} matches)`).join(" · ")}. Treat this as a possible target.</p>}{brief.pressureTargets.map(p=><p key={p.name}>Possible pressure target: {p.name}, {p.intercepted}/{p.total} recorded passes intercepted.</p>)}</article>
    </div>
    <div className="op-brief-review"><div><small>ADVISORY PLAN</small><strong>{brief.style}</strong><p>{brief.target} {brief.tradeOff} The opponent may set up differently.</p></div>
      {!review && <button disabled={blocked} onClick={()=>{setChosen(career.formation);setReview(true);}}>Review suggested plan</button>}
    </div>
    {review && preview && <div className="op-brief-confirm" role="group" aria-label="Confirm tactical changes">
      <label>Formation to use<select value={chosen} onChange={e=>setChosen(e.target.value)}>{FORMATION_OPTIONS.map(x=><option key={x} value={x}>{x}{x===career.formation ? " · Current" : ""}{x===brief.suggestedFormation ? " · Suggested" : ""}</option>)}</select></label>
      <p>Estimated system familiarity {preview.current}% → {preview.proposed}%. {chosen !== career.formation ? "The same XI will be reassigned to the new shape." : "Keep your current formation."} The suggested style changes phase instructions and team settings.</p>
      <div className="op-brief-settings">{preview.settings.map(s=><span key={s.key}>{({pressingIntensity:"Press",defensiveLine:"Defensive line",passingTempo:"Tempo",attackingWidth:"Width",defensiveCompactness:"Compactness"})[s.key]} <b>{s.before ?? "Default"} → {s.after}</b></span>)}</div>
      {chosen !== career.formation && <>
        <div className="op-brief-settings"><span>Role changes <b>{preview.changedSlots}/{preview.reassigned.length}</b></span><span>Position fit <b>{preview.averagePositionFit}%</b></span><span>Positional mismatches <b>{preview.mismatches}</b></span></div>
        <details><summary>Review player roles before confirming</summary><div className="op-brief-player-list">{preview.reassigned.map(p=><div key={p.id}><b>{p.name}</b><span>{p.previousRole ?? "—"} → {p.role ?? "—"}</span></div>)}</div></details>
      </>}
      <div><button disabled={blocked} onClick={()=>{setCareer(applyReviewedMatchPlan(career,brief.style,chosen));setReview(false);}}>Confirm plan</button><button onClick={()=>setReview(false)}>Cancel</button></div>
    </div>}
  </section>;
}
