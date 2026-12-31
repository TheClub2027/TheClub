"use client";

import { useState } from "react";
import { appealClubSuspension, currentClubOnboarding, decideClubTarget, introduceManager, setClubDiscipline, type DisciplinePolicy } from "@/lib/club-onboarding";
import { getClub, getCurrentLeague, type Career } from "@/lib/game";

export function ClubOnboardingDesk({ career, setCareer, section }: { career: Career; setCareer: (career: Career) => void; section: "board" | "discipline" | "introduction" }) {
  const state = currentClubOnboarding(career);
  const [target, setTarget] = useState(state.target);
  const [policy, setPolicy] = useState<DisciplinePolicy>(state.discipline ?? "Standard");
  const club = getClub(career);
  const leagueSize = getCurrentLeague(career).clubs;
  if (career.unemployed || career.ownershipCareer) return null;
  if (section === "introduction") return <section className="onboarding-desk">
    <div className="onboarding-scene"><img src="/manager-dressing-room.webp" alt="Players seated in the dressing room listening to their manager" /><div><small>FIRST TEAM · DRESSING ROOM</small><h2>Meet the squad</h2></div></div>
    {state.introduction ? <p role="status">Introduction recorded · {state.introduction} approach.</p> : <>
      <p>Introduce yourself to {club.name}. Your approach will shape the squad’s first impression.</p>
      <div className="onboarding-options">{(["Supportive", "Ambitious", "Direct"] as const).map(tone => <button key={tone} type="button" className="button button-secondary" onClick={() => setCareer(introduceManager(career, tone))}>{tone} introduction</button>)}</div>
    </>}
  </section>;
  if (section === "board") return <section className="onboarding-desk"><small>BOARDROOM · SEASON MANDATE</small><h3>Agree the league objective</h3>
    <p>The board proposes a top-{state.originalTarget} finish. A major reduction may lead to a counteroffer.</p>
    {state.boardStatus === "agreed" ? <p role="status">Agreed target · top {state.target}</p> : <>
      {state.boardStatus === "countered" && <p role="status">The board counteroffers a top-{state.target} finish. Accept it or propose another target.</p>}
      <div className="onboarding-options"><button type="button" className="button button-primary" onClick={() => setCareer(decideClubTarget(career, state.target))}>Accept top {state.target}</button>
        <label>Propose top <input type="number" min={1} max={leagueSize} value={target} onChange={e => setTarget(Number(e.target.value))} /></label>
        <button type="button" className="button button-secondary" disabled={!Number.isInteger(target) || target < 1 || target > leagueSize} onClick={() => setCareer(decideClubTarget(career, target))}>Submit revision</button></div>
    </>}
  </section>;
  return <section className="onboarding-desk"><small>CLUB OFFICE · DISCIPLINE</small><h3>Disciplinary policy</h3>
    <p>Choose the club response to a dismissal. Competition suspensions still apply independently.</p>
    <div className="onboarding-options"><select aria-label="Disciplinary policy" value={policy} onChange={e => setPolicy(e.target.value as DisciplinePolicy)}>
      <option value="Private review">Private review · warning</option><option value="Standard">Standard · ¼ weekly wage</option><option value="Strict">Strict · ½ weekly wage</option>
    </select><button type="button" className="button button-primary" onClick={() => setCareer(setClubDiscipline(career, policy))}>Save policy</button></div>
    {state.discipline && <p role="status">Current policy · {state.discipline}</p>}
    {state.sanctions.length > 0 && <ul>{state.sanctions.map(s => <li key={s.id}>{s.name} · {s.kind}{s.amount ? " · £" + s.amount.toLocaleString() : ""}</li>)}</ul>}
    {career.players.filter(p => p.clubId === career.clubId && p.suspensionBans?.some(b => b.reason === "straight-red" && b.remainingMatches > 0 && !b.appealed)).map(p =>
      <div className="onboarding-options" key={p.id}><span>{p.name} · suspension</span><button type="button" className="button button-secondary" onClick={() => setCareer(appealClubSuspension(career, p.id))}>Appeal ban</button></div>)}
  </section>;
}
