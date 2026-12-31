"use client";
import { useState } from "react";
import type { Career } from "@/lib/game";
import { decisionDestination, getDecisionQueue, getFinancialVariance, getTacticalEvidence, saveFinancialBaseline, type DecisionDestination } from "@/lib/decision-intelligence";

type Destination = DecisionDestination | "inbox" | "training" | "season-desk" | "archive" | "analytics" | "management-desk";
const money = (n: number) => new Intl.NumberFormat("en-GB",{style:"currency",currency:"GBP",maximumFractionDigits:0}).format(n);
const label = (s: string) => s.replace(/([A-Z])/g," $1").replace(/^./,x=>x.toUpperCase());

export default function EvidenceDesk({ career, setCareer, onNavigate, onOpenDecision }: { career: Career; setCareer: (c: Career) => void; onNavigate: (d: Destination) => void; onOpenDecision: (id: string) => void }) {
  const [tab,setTab] = useState<"Decision Queue"|"Tactical Evidence"|"Financial Variance"|"Career Timeline">("Decision Queue");
  const queue = tab === "Decision Queue" ? getDecisionQueue(career) : [];
  const tactics = tab === "Tactical Evidence" ? getTacticalEvidence(career) : [];
  const finance = tab === "Financial Variance" ? getFinancialVariance(career) : null;
  return <section className="evidence-desk" aria-label="Management evidence desk">
    <nav aria-label="Evidence sections">{(["Decision Queue","Tactical Evidence","Financial Variance","Career Timeline"] as const).map(t => <button key={t} aria-pressed={tab===t} onClick={()=>setTab(t)}>{t}</button>)}</nav>
    {tab === "Decision Queue" && <><h2>Decision Queue</h2><p>Required responses appear first. Open the relevant workspace to act on each item.</p>
      <div className="evidence-grid">{queue.map(item => <article key={item.id}><span className={"evidence-tag "+(item.required ? "required" : "")}>{item.required ? "Required" : item.priority}</span><h3>{item.title}</h3><p>{item.detail}</p>{item.deadline && <strong>Respond by {item.deadline}</strong>}<small>{item.owner} · {item.consequence}</small>
      <button onClick={()=>item.required ? onOpenDecision(item.id) : onNavigate(decisionDestination(item.route))}>Open {item.required ? "Decision" : label(item.route)}</button></article>)}</div>
      {!queue.length && <p>No outstanding decisions or alerts.</p>}</>}
    {tab === "Tactical Evidence" && <><h2>Tactical Evidence</h2><p>Recorded match actions alongside the pre-match plan. Missing observations are shown as unavailable.</p>
      <div className="evidence-grid">{tactics.map(t => <article key={t.id}><span className="evidence-tag">{t.date}</span><h3>Against {t.opponent}</h3><p>{t.formation ?? "Shape unavailable"} · {t.style ?? "Style unavailable"}</p>
      {t.instructions ? <><h4>Kick-off Instructions</h4><dl>{[["On the ball",t.instructions.onBall],["Transition",t.instructions.transition],["Off the ball",t.instructions.offBall]].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></> : <small>Detailed kick-off instructions unavailable for this match.</small>}
      {t.settings && <dl>{[["Press",t.settings.press],["Defensive line",t.settings.line],["Tempo",t.settings.tempo],["Width",t.settings.width]].map(([k,v])=><div key={k}><dt>{k} · 0–100</dt><dd>{v ?? "Unavailable"}</dd></div>)}</dl>}
      <h4>Chance Quality</h4><dl>{t.chanceQuality.buckets.map(b=><div key={b.label}><dt>{b.label} · {b.attempts} shots</dt><dd>{b.xg.toFixed(2)} xG</dd></div>)}</dl><small>{t.chanceQuality.unclassified} shots without xG · {t.shotOutcomes.goal} recorded goals</small>
      <h4>Observed Play</h4>
      {t.findings.length > 0 && <dl>{t.findings.map(f => <div key={f.phase}><dt>{f.phase} · {f.instruction} · {f.confidence} sample</dt><dd>{f.observation}</dd></div>)}</dl>}
      <small>{t.passes} classified passes · {t.passes >= 100 ? "Higher" : t.passes >= 30 ? "Moderate" : "Limited"} sample</small>
      {t.accuracy !== null && <div className="evidence-meter"><span>Pass Accuracy · {t.accuracy}%</span><meter min={0} max={100} value={t.accuracy} /></div>}
      {t.pressureSuccess !== null && <div className="evidence-meter"><span>Pressure Success · {t.pressureSuccess}%</span><meter min={0} max={100} value={t.pressureSuccess} /></div>}
      <dl>{[["Progressive passes",t.progressive],["Expected goals",t.xg.toFixed(2)],["Pressing contests",t.pressureAttempts],["Observed line height",t.line === null ? "Unavailable" : t.line+" m"],["In-possession width",t.inWidth === null ? "Unavailable" : t.inWidth+" m"],["Out-of-possession width",t.outWidth === null ? "Unavailable" : t.outWidth+" m"]].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      <small>{t.shapeSamples} shape samples · Observations include in-game changes.</small></article>)}</div>
      {!tactics.length && <p>Complete a match with recorded action data to populate this report.</p>}<button onClick={()=>onNavigate("tactics")}>Review Tactics</button></>}
    {tab === "Financial Variance" && finance && <><h2>Financial Variance</h2><p>Annual forecast drivers as of {finance.date}. Actual ledger entries are shown separately.</p>
      <article className="evidence-baseline"><h3>Forecast Baseline</h3>{finance.baseline ? <><p>Saved {finance.baseline.date}</p><dl>{[["Income",finance.income-finance.baseline.income],["Expenditure",finance.expenditure-finance.baseline.expenditure],["Net",finance.net-finance.baseline.net]].map(([k,v])=><div key={k}><dt>{k} change</dt><dd>{money(Number(v))}</dd></div>)}</dl></> : <p>Save a baseline to compare future forecasts this season.</p>}
      <button onClick={()=>setCareer(saveFinancialBaseline(career))}>{finance.baseline ? "Replace Baseline" : "Save Baseline"}</button></article>
      {finance.baseline && <article className="evidence-baseline"><h3>What Changed</h3>{finance.incomeChanges && finance.expenditureChanges ? <div className="evidence-grid">{([["Income Drivers",finance.incomeChanges],["Cost Drivers",finance.expenditureChanges]] as const).map(([title,drivers])=><div key={title}><h4>{title}</h4>{drivers.length ? <dl>{drivers.map(d=><div key={d.label}><dt>{label(d.label)}</dt><dd>{d.change > 0 ? "+" : ""}{money(d.change)}</dd></div>)}</dl> : <p>No changes since baseline.</p>}</div>)}</div> : <p>This older baseline has no driver breakdown. Save a new baseline to track changes by category.</p>}</article>}
      <article className="evidence-baseline"><h3>Transfer Cash Commitments</h3>
        <p>Next 12 months · receivable {money(finance.transferSchedule.receivable)} · payable {money(finance.transferSchedule.payable)}</p>
        <details><summary>Dated payments and contingent exposure</summary><dl>{finance.transferSchedule.rows.map((r,i)=><div key={i}><dt>{r.date} · {r.player} · {r.kind}</dt><dd>{money(r.amount)}</dd></div>)}</dl>
        {finance.transferSchedule.exposure.map((r,i)=><p key={i}>{r.player} · {money(r.amount)} after {r.appearances} appearances (conditional)</p>)}
        {finance.transferSchedule.contingentReceipts.map((r,i)=><p key={"receipt-"+i}>Potential receipt · {r.player} · {money(r.amount)} · {r.trigger}{r.threshold ? " · " + r.threshold : ""}</p>)}{finance.transferSchedule.performanceExposure.map((r,i)=><p key={"performance-"+i}>{r.player} · {money(r.amount)} for {r.trigger}{r.threshold ? " · " + r.threshold : ""} (conditional)</p>)}
        {!finance.transferSchedule.rows.length && !finance.transferSchedule.exposure.length && !finance.transferSchedule.performanceExposure.length && !finance.transferSchedule.contingentReceipts.length && <p>No scheduled payments or conditional bonuses.</p>}</details></article>
      <article className="evidence-baseline"><h3>Cash Sensitivity</h3><p>Illustrative annual changes to matchday income, broadcast and sponsorship, and payroll. Other commitments remain fixed.</p><dl>{finance.scenarios.map(s=><div key={s.name}><dt>{s.name} · matchday {Math.round(s.attendance*100)}% · central {Math.round(s.central*100)}% · payroll {Math.round(s.payroll*100)}%</dt><dd>{money(s.closingBalance)}{s.fundingGap > 0 ? " · funding gap " + money(s.fundingGap) : ""}</dd></div>)}</dl></article>
      <div className="evidence-grid"><article><h3>Forecast Income</h3><strong>{money(finance.income)}</strong><dl>{finance.incomeDrivers.map(d=><div key={d.label}><dt>{label(d.label)}</dt><dd>{money(d.amount)}</dd></div>)}</dl></article>
      <article><h3>Forecast Expenditure</h3><strong>{money(finance.expenditure)}</strong><dl>{finance.costDrivers.map(d=><div key={d.label}><dt>{label(d.label)}</dt><dd>{money(d.amount)}</dd></div>)}</dl></article>
      <article><h3>Net Outlook</h3><strong>{money(finance.net)}</strong><p>Projected closing cash {money(finance.closingBalance)}. Forecasts assume the current squad and facilities.</p><h3>Recent Ledger Entries</h3>
      {finance.recentEntries.length ? <dl>{finance.recentEntries.map((e,i)=><div key={i}><dt>{e.date} · {e.label}</dt><dd>{money(e.amount)}</dd></div>)}</dl> : <p>No recent entries.</p>}</article></div>
      <button onClick={()=>onNavigate("finance")}>Open Finances</button></>}
    {tab === "Career Timeline" && <><h2>Career Timeline</h2><p>Recorded managerial appointments, decisions and season outcomes.</p>
      <div className="evidence-grid">{(career.managerCareerHistory ?? []).map(a=><article key={a.id}><span className="evidence-tag">Season {a.startSeason}{a.endSeason ? "–"+a.endSeason : " · Present"}</span><h3>{a.clubName}</h3><p>{a.wins} wins · {a.draws} draws · {a.losses} losses</p></article>)}
      {(career.decisionOutcomes ?? []).filter(d => d.clubId === career.clubId).slice().reverse().map(d => <article key={d.id}><span className="evidence-tag">{d.date} · {d.kind}</span><h3>{d.subject}</h3><p>{d.immediate}</p><small>{d.reviewed ?? "Review due " + d.reviewDate}</small></article>)}
      {(career.decisionJournal ?? []).slice().reverse().map(d=><article key={d.id}><span className="evidence-tag">{d.date}</span><h3>{d.kind}</h3><p>{d.note}</p><small>{d.formation} · {d.style}</small></article>)}</div>
      <button onClick={()=>onNavigate("archive")}>Open Club Archive</button></>}
  </section>;
}
