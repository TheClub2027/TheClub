"use client";
import { useState } from "react";
import type { Career } from "@/lib/game";
import { businessMetrics } from "@/lib/owner-business";

const money = (v: number) => "£" + Math.round(v).toLocaleString("en-GB");
export default function PortfolioRiskComparison({ career }: { career: Career }) {
  const [selected, setSelected] = useState("");
  const owner = career.ownershipCareer;
  if (!owner) return null;
  const rows = owner.ownedClubIds.flatMap(id => {
    const club = career.clubs.find(c => c.id === id), m = businessMetrics(career,id);
    if (!club || !m) return [];
    const loans = (owner.loans ?? []).filter(l => l.clubId === id && l.status !== "repaid");
    const projects = (owner.capitalProjects ?? []).filter(p => p.clubId === id && p.status === "Funded");
    const annualCost = m.expenses / 12;
    return [{ club, m, loans, projects, runway: annualCost > 0 ? Math.max(0,m.cash) / annualCost : null }];
  }).sort((a,b) => b.m.risk - a.m.risk);
  const detail = rows.find(r => r.club.id === selected);
  return <section className="panel card-pad portfolio-risk-comparison"><p className="eyebrow">PORTFOLIO</p><h2>Liquidity and project exposure</h2>
    <p>Cash runway uses projected annual expenditure. Club debt and owner acquisition loans are shown separately.</p>
    <table className="tactical-compare"><thead><tr><th>Club</th><th>Cash</th><th>Runway</th><th>Risk</th><th>Projects</th><th>Review</th></tr></thead>
    <tbody>{rows.map(r => <tr key={r.club.id}><th>{r.club.name}</th><td>{money(r.m.cash)}</td><td>{r.runway === null ? "Unknown" : r.runway.toFixed(1) + " mo"}</td><td>{r.m.risk}/100</td><td>{r.projects.length}</td><td><button type="button" aria-pressed={selected === r.club.id} onClick={() => setSelected(selected === r.club.id ? "" : r.club.id)}>Details</button></td></tr>)}</tbody></table>
    {detail && <article><h3>{detail.club.name} obligations</h3><p>Club debt {money(detail.m.debt)} · Owner acquisition loans {money(detail.loans.reduce((s,l) => s + l.outstandingBalance,0))}</p>
      {detail.loans.map(l => <p key={l.id}>{l.status} · {money(l.annualPrincipalPayment)} annual principal · {l.termSeasonsRemaining} seasons remaining</p>)}
      {detail.projects.map(p => <p key={p.id}>{p.facility} · {money(p.cost)} funded · completion season {p.completionSeason}</p>)}
      {!detail.loans.length && !detail.projects.length && <p>No active owner loans or funded projects recorded.</p>}</article>}
  </section>;
}
