"use client";
import { useState, type CSSProperties } from "react";
import { canChangeSquadNumbers, confirmSquadNumbers, getClub, getScoutingBudget, getSquadNumbers, setScoutingBudget, setSquadNumber, getCalendarDate, type Career } from "@/lib/game";

export function ScoutingQueue({ career }: { career: Career }) {
  const today = getCalendarDate(career);
  const assignments = [...(career.scoutingAssignments ?? []), ...(career.oppositionScoutingAssignments ?? [])]
    .filter(a => a.clubId === career.clubId).sort((a, b) => a.availableDate.localeCompare(b.availableDate));
  return <section className="planning-control"><h2>Scouting Queue</h2>
    {assignments.length ? <div className="season-fixture-list">{assignments.map(a => <div key={a.id}>
      <strong>{"playerId" in a ? career.players.find(p => p.id === a.playerId)?.name ?? "Player Report" : "Opposition Report"}</strong>
      <span>{"scoutName" in a ? a.scoutName ?? "Scouting Team" : "Scouting Team"}</span><span>{a.availableDate <= today ? "Ready" : `Due ${a.availableDate}`}</span>
    </div>)}</div> : <p>No reports currently commissioned.</p>}
  </section>;
}

export function SquadNumbers({ career, setCareer }: { career: Career; setCareer: (c: Career) => void }) {
  const numbers = getSquadNumbers(career);
  const editable = canChangeSquadNumbers(career);
  return <details className="planning-control"><summary>Season squad numbers {career.confirmedSquadNumbersSeason === career.season ? "· Confirmed" : ""}</summary>
    <p>Choose a number to swap it with its current holder. Confirm before the first league match.</p>
    {!editable && <p>Numbers are locked after the first league match.</p>}
    <div className="number-grid">{career.players.filter(p => p.clubId === career.clubId && !p.retired && p.age >= 16).map(p => <label key={p.id}><span>{p.name}</span><select disabled={!editable} value={numbers[p.id] ?? ""} onChange={e => setCareer(setSquadNumber(career, p.id, Number(e.target.value)))}>{Array.from({length: 99}, (_, i) => <option key={i+1} value={i+1}>{i+1}</option>)}</select></label>)}</div>
    <button type="button" className="button button-primary" disabled={!editable} onClick={() => setCareer(confirmSquadNumbers(career))}>Confirm season numbers</button>
  </details>;
}

export function ScoutingBudget({ career, setCareer }: { career: Career; setCareer: (c: Career) => void }) {
  const club = getClub(career);
  const current = getScoutingBudget(career);
  const [draftShare, setDraftShare] = useState<number | null>(null);
  const available = club.transferBudget + (club.scoutingBudget === undefined ? 0 : current);
  const share = draftShare ?? (available ? Math.min(100, current / available * 100) : 0);
  const value = Math.min(available, Math.round(available * share / 100));
  const money = (n: number) => new Intl.NumberFormat("en-GB", {style: "currency", currency: "GBP", maximumFractionDigits: 0}).format(n);
  return <section className="planning-control"><h2>Scouting And Transfer Budget</h2><p>Drag the marker to move funds between scouting and transfers.</p>
    <form className="budget-allocation" onSubmit={e => {e.preventDefault(); setCareer(setScoutingBudget(career, value)); setDraftShare(null);}}>
      <div className="budget-allocation-labels"><span>Scouting Budget <strong>{money(value)}</strong></span><span>Transfer Budget <strong>{money(available - value)}</strong></span></div>
      <input type="range" min="0" max="100" step="0.1" value={share} disabled={!available}
        aria-label="Budget allocation between scouting and transfers"
        aria-valuetext={`Scouting ${money(value)}, transfers ${money(available - value)}`}
        style={{ "--scouting-share": share + "%" } as CSSProperties}
        onChange={e => setDraftShare(Number(e.target.value))} />
      <div className="budget-allocation-actions"><small>Total allocation · {money(available)}</small>
        <button className="button button-secondary" disabled={draftShare === null}>Apply Budget</button>
        {draftShare !== null && <button type="button" className="button button-secondary" onClick={() => setDraftShare(null)}>Reset</button>}
      </div>
    </form>
  </section>;
}
