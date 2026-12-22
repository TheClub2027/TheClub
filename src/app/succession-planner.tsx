"use client";
import { developmentOpinion } from "@/lib/development-opinion";

import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import { ArrowDownToLine, ArrowUpRight, CalendarClock, GraduationCap, ShieldAlert, Wallet } from "lucide-react";
import { getClub, getSquadSuccessionPlan, formatMoney } from "@/lib/game";
import type { Career, SquadSuccessionScenario } from "@/lib/game";

const cash = (value: number) => formatMoney(value, true);
const csvCell = (value: string | number) => `"${String(value).replace(/"/g, '""')}"`;

export function FinanceSquadForecast({ career, onPlayerProfile }: { career: Career; onPlayerProfile: (playerId: string) => void }) {
  const [scenario, setScenario] = useState<SquadSuccessionScenario>("Agreed terms");
  const [selectedOffset, setSelectedOffset] = useState(0);
  const club = getClub(career);
  const plan = useMemo(() => getSquadSuccessionPlan(career, club.id, 5, scenario), [career, club.id, scenario]);
  const playersById = useMemo(() => new Map(career.players.map((player) => [player.id, player])), [career.players]);
  const nameFor = (id: string) => playersById.get(id)?.name ?? "Player record unavailable";
  const selected = plan[selectedOffset] ?? plan[0];
  const largestPayroll = Math.max(1, ...plan.map((item) => item.annualWages));

  const exportPlan = () => {
    const columns = ["Season", "Season year", "Scenario", "Senior players under contract", "Academy arrivals age 16-20", "Weekly player wages", "Annual wages", "Expected match bonuses", "Loyalty payments", "Transfer instalments due", "Known commitments", "Expiring players", "Ageing core"];
    const rows = plan.map((year) => [
      year.season,
      `${year.year}/${String(year.year + 1).slice(-2)}`,
      scenario,
      year.seniorSquad,
      year.academyArrivals.length,
      year.weeklyWages,
      year.annualWages,
      year.expectedMatchBonuses,
      year.loyaltyPayments,
      year.transferInstalments,
      year.knownCommitments,
      year.expiringContracts.map((item) => nameFor(item.playerId)).join("; "),
      year.ageingCore.map((item) => nameFor(item.playerId)).join("; "),
    ]);
    const content = [columns, ...rows].map((row) => row.map((value) => csvCell(value)).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([content], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${club.id}-five-season-squad-plan.csv`;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
  };

  if (!selected) return null;
  return <div className="succession-page">
    <header className="succession-heading">
      <div><p className="eyebrow">SPORTING DIRECTOR’S DESK · FIVE SEASONS</p><h1>Squad succession</h1><p>See who is coming through, which contracts need decisions, and what your current commitments cost over the next five seasons.</p></div>
      <button type="button" className="button button-secondary" onClick={exportPlan}><ArrowDownToLine size={15} /> Export five-year plan</button>
    </header>

    <section className="succession-controls panel">
      <div><span className="eyebrow">WAGE SCENARIO</span><p>Compare the signed clauses with a simple 3% annual planning assumption.</p></div>
      <div className="succession-scenario-tabs" role="group" aria-label="Choose wage projection scenario">
        {(["Agreed terms", "3% annual growth"] as const).map((option) => <button type="button" key={option} className={scenario === option ? "selected" : ""} aria-pressed={scenario === option} onClick={() => setScenario(option)}>{option}</button>)}
      </div>
    </section>

    <nav className="succession-timeline" aria-label="Select projected season">
      {plan.map((year, index) => <button type="button" key={year.season} className={selectedOffset === index ? "selected" : ""} aria-pressed={selectedOffset === index} onClick={() => setSelectedOffset(index)}>
        <span>SEASON {year.season}</span><strong>{year.year}/{String(year.year + 1).slice(-2)}</strong><small>{cash(year.annualWages)} player payroll</small>
      </button>)}
    </nav>

    <section className="succession-metrics">
      <article className="panel"><span><Wallet size={16} /> PLAYER PAYROLL</span><strong>{cash(selected.weeklyWages)}<small> per week</small></strong><em>{cash(selected.annualWages)} annualised across 52 weeks</em></article>
      <article className="panel"><span><CalendarClock size={16} /> KNOWN COMMITMENTS</span><strong>{cash(selected.knownCommitments)}</strong><em>Wages, estimated bonuses, loyalty and due instalments</em></article>
      <article className="panel"><span><ShieldAlert size={16} /> CONTRACT WATCH</span><strong>{selected.expiringContracts.length}</strong><em>{selected.ageingCore.length} ageing players under contract</em></article>
      <article className="panel"><span><GraduationCap size={16} /> ACADEMY ARRIVALS</span><strong>{selected.academyArrivals.length}</strong><em>Prospects reaching senior football ages 16–20</em></article>
    </section>

    <section className="panel succession-payroll-panel">
      <div className="succession-section-heading"><div><p className="eyebrow">COMMITMENT CURVE</p><h2>Player wages by season</h2></div><span>{scenario === "Agreed terms" ? "Signed rises applied during each deal" : "3% annual growth applied to current squad"}</span></div>
      <div className="succession-payroll-chart" role="img" aria-label={`Five year payroll projection. Selected season ${selected.season} costs ${cash(selected.annualWages)} per year`}>
        {plan.map((year, index) => <button type="button" key={year.season} className={`succession-payroll-column ${selectedOffset === index ? "selected" : ""}`} onClick={() => setSelectedOffset(index)} aria-label={`Select season ${year.season}, annual player wages ${cash(year.annualWages)}`}>
          <span>{cash(year.annualWages)}</span><i><b style={{ height: `${Math.max(5, year.annualWages / largestPayroll * 100)}%` }} /></i><strong>S{year.season}</strong>
        </button>)}
      </div>
    </section>

    <div className="succession-detail-grid">
      <SuccessionList title="Decisions due" eyebrow="CONTRACTS ENDING WITHIN THE SEASON" icon={<CalendarClock size={15} />} empty="No current contracts end in this season." items={selected.expiringContracts.map((item) => ({ playerId: item.playerId, playerName: nameFor(item.playerId), detail: `${item.position} · age ${item.age} · ${item.overall} OVR`, flag: playersById.get(item.playerId)?.contractYears === selectedOffset ? "Needs a deal" : "Expires this season" }))} onPlayerProfile={onPlayerProfile} />
      <SuccessionList title="Ageing core" eyebrow="SUCCESSION RISK" icon={<ShieldAlert size={15} />} empty="No contracted first-team players reach 32 in this season." items={selected.ageingCore.map((item) => ({ playerId: item.playerId, playerName: nameFor(item.playerId), detail: `${item.position} · age ${item.age} · ${item.overall} OVR`, flag: `${item.age >= 35 ? "Retirement watch · " : ""}${item.contractYearsRemaining} season${item.contractYearsRemaining === 1 ? "" : "s"} left` }))} onPlayerProfile={onPlayerProfile} />
      <SuccessionList title="Academy arrivals" eyebrow="FIRST-TEAM AGE WINDOW" icon={<GraduationCap size={15} />} empty="No current academy players enter the senior age band this season." items={selected.academyArrivals.map((item) => ({ playerId: item.playerId, playerName: nameFor(item.playerId), detail: `${item.position} · age ${item.age} · ${item.overall} OVR`, flag: developmentOpinion(item.potential, 75) }))} onPlayerProfile={onPlayerProfile} />
    </div>

    <section className="panel succession-cash-panel">
      <div className="succession-section-heading"><div><p className="eyebrow">TRANSFER CASHFLOW</p><h2>Instalments due</h2></div><strong>{cash(selected.transferInstalments)}</strong></div>
      <p>Only transfer instalments already agreed and scheduled for this season are included. Unconfirmed renewals, future signings and player sales are left out.</p>
      {selected.transferInstalments > 0 ? <span className="succession-cash-note"><ArrowUpRight size={14} /> This amount sits on top of player payroll and contract bonuses.</span> : <span className="succession-cash-note">No buyer instalments are scheduled for this season.</span>}
    </section>
    <p className="succession-footnote">Planning estimate for {club.name}. It follows current contracts and saved transfer schedules; player development, renewals, sales and future recruitment can change the picture.</p>
  </div>;
}

function SuccessionList({ title, eyebrow, icon, empty, items, onPlayerProfile }: { title: string; eyebrow: string; icon: ReactNode; empty: string; items: { playerId: string; playerName: string; detail: string; flag: string }[]; onPlayerProfile: (playerId: string) => void }) {
  return <section className="panel succession-list-panel">
    <div className="succession-section-heading"><div><p className="eyebrow">{eyebrow}</p><h2>{title}</h2></div>{icon}</div>
    {items.length ? <div className="succession-player-list">{items.map((item) => <button type="button" key={item.playerId} onClick={() => onPlayerProfile(item.playerId)}><span className="succession-player-main"><strong>{item.playerName}</strong><small>{item.detail}</small></span><span className="succession-player-flag">{item.flag}<ArrowUpRight size={12} /></span></button>)}</div> : <p className="succession-empty">{empty}</p>}
  </section>;
}
