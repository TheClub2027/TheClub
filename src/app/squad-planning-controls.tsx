"use client";
import { useState } from "react";
import { canChangeSquadNumbers, confirmSquadNumbers, getClub, getScoutingBudget, getSquadNumbers, setScoutingBudget, setSquadNumber, type Career } from "@/lib/game";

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
  const [amount, setAmount] = useState(String(current));
  const available = club.transferBudget + (club.scoutingBudget === undefined ? 0 : current);
  const value = Number(amount);
  const money = (n: number) => new Intl.NumberFormat("en-GB", {style: "currency", currency: "GBP", maximumFractionDigits: 0}).format(n);
  return <section className="planning-control"><h2>Scouting budget</h2><p>Fund player, area and opposition reports from your club allocation. Changes move funds between scouting and transfers.</p>
    <div className="budget-summary"><span>Scouting available <strong>{money(current)}</strong></span><span>Transfer budget <strong>{money(club.transferBudget)}</strong></span></div>
    <form onSubmit={e => {e.preventDefault(); if (Number.isFinite(value) && value >= 0 && value <= available) setCareer(setScoutingBudget(career, value));}}>
      <label>New scouting allocation <input type="number" min="0" max={available} step="1" value={amount} onChange={e => setAmount(e.target.value)} /></label>
      <button className="button button-secondary" disabled={!amount || !Number.isFinite(value) || value < 0 || value > available}>Update budget</button>
    </form>
  </section>;
}
