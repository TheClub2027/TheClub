"use client";

import { useState } from "react";
import { appealClubSuspension, currentClubOnboarding, decideClubTarget, introduceManager, setClubDiscipline, setDisciplineRules, defaultDisciplineRules, DISCIPLINE_INCIDENTS, DISCIPLINE_ACTIONS, type DisciplinePolicy, type DisciplineRules } from "@/lib/club-onboarding";
import { getClub, getCurrentLeague, type Career } from "@/lib/game";

export function ClubOnboardingDesk({ career, setCareer, section }: { career: Career; setCareer: (career: Career) => void; section: "board" | "discipline" | "introduction" }) {
  const state = currentClubOnboarding(career);
  const [target, setTarget] = useState(state.target);
  const [policy, setPolicy] = useState<DisciplinePolicy>(state.discipline ?? "Standard");
  const [rules, setRules] = useState<DisciplineRules>(() => state.disciplineRules ?? defaultDisciplineRules(state.discipline ?? "Standard"));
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
    <p>Set the club response for each incident. Competition suspensions apply separately. Demotion removes the player from the starting XI.</p>
    <div className="onboarding-options"><label>Policy preset <select aria-label="Disciplinary policy preset" value={policy} onChange={e => { const value = e.target.value as DisciplinePolicy; setPolicy(value); setRules(defaultDisciplineRules(value)); }}>
      <option value="Private review">Private review</option><option value="Standard">Standard</option><option value="Strict">Strict</option>
    </select></label></div>
    <div className="discipline-rules">{DISCIPLINE_INCIDENTS.map(incident => <label key={incident}><span>{incident}</span><select value={rules[incident]} onChange={e => setRules(current => ({ ...current, [incident]: e.target.value as DisciplineRules[typeof incident] }))}>{DISCIPLINE_ACTIONS.map(action => <option key={action}>{action}</option>)}</select></label>)}</div>
    <button type="button" className="button button-primary" onClick={() => setCareer(setDisciplineRules(setClubDiscipline(career, policy), rules))}>Save policy</button>
    {state.discipline && <p role="status">Current policy · {state.discipline}</p>}
    {state.sanctions.length > 0 && <ul>{state.sanctions.map(s => <li key={s.id}>{s.name} · {s.detail}</li>)}</ul>}
    {career.players.filter(p => p.clubId === career.clubId && p.suspensionBans?.some(b => b.reason === "straight-red" && b.remainingMatches > 0 && !b.appealed)).map(p =>
      <div className="onboarding-options" key={p.id}><span>{p.name} · suspension</span><button type="button" className="button button-secondary" onClick={() => setCareer(appealClubSuspension(career, p.id))}>Appeal ban</button></div>)}
  </section>;
}
