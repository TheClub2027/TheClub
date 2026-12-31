"use client";
import { useState } from "react";
import { repayOwnerLoan, allocateOwnerCapital, negotiateOwnerSponsor, setOwnerTicketPrice, getLocalStandardTicketPrice, fundOwnerGroundInvestment, getOwnerGroundInvestment, type OwnerGroundInvestment, fundOwnerCapitalProject, cancelOwnerCapitalProject, getClubFacilityUpgradeCost, appointOwnerDirector, approveOwnerSponsor, getOwnerClubPolicy, getOwnerReserve, getOwnerSponsorOffers, getFinancialComplianceReport, getClubMarketValue, getClubFinancialForecast, setOwnerClubPolicy, OWNER_BOARD_ROLES, type Career, type OwnerClubPolicy, type OwnerBoardRole } from "@/lib/game";
import { getConstructionFunding } from "@/lib/stadium-finance";
import { getOwnerStaffShortlist } from "@/lib/ownership-shortlist";

const money = (n: number) => "£" + Math.round(n).toLocaleString("en-GB");
const priorities: OwnerClubPolicy["priority"][] = ["Balanced", "Sporting development", "Financial stability", "Commercial growth"];

export default function OwnerGovernance({ career, setCareer, section }: { career: Career; setCareer: (career: Career) => void; section: "Governance" | "Investment Strategy" | "Commercial Strategy" | "Portfolio Risk" | "Capital Projects" | "Supporter Relations" }) {
  const owner = career.ownershipCareer;
  const [selected, setSelected] = useState(career.clubId);
  const [role, setRole] = useState<OwnerBoardRole>("Finance Director");
  const [candidate, setCandidate] = useState("");
  const [sponsorDraft, setSponsorDraft] = useState<Record<string, { annual: number; years: number }>>({});
  const [loanPayment, setLoanPayment] = useState<Record<string, number>>({});
  const [capitalDraft, setCapitalDraft] = useState({ amount: 1000000, debt: 25 });
  const [ticket, setTicket] = useState<number | null>(null);
  const [draft, setDraft] = useState<{ clubId: string; policy: OwnerClubPolicy } | null>(null);
  if (!owner) return null;
  const clubs = owner.ownedClubIds.map(id => career.clubs.find(c => c.id === id)).filter((c): c is NonNullable<typeof c> => Boolean(c));
  const club = clubs.find(c => c.id === selected) ?? clubs[0];
  if (!club) return <p>No controlling holdings remain.</p>;
  const saved = getOwnerClubPolicy(career, club.id);
  const policy = draft?.clubId === club.id ? draft.policy : saved;
  const update = (change: Partial<OwnerClubPolicy>) => setDraft({ clubId: club.id, policy: { ...policy, ...change } });
  const reserve = getOwnerReserve(career, club.id, policy.reserveMonths);
  const candidates = section === "Governance" ? getOwnerStaffShortlist(career, club.id, role, true) : [];
  const chosen = candidates.find(c => c.id === candidate);
  const outgoing = club.board?.find(p => p.role === role);
  const appointmentCost = (outgoing?.wage ?? 0) * 12 + Math.max(250, chosen?.wage ?? 0) * 4;
  const compliance = getFinancialComplianceReport(career, club.id);
  const forecast = getClubFinancialForecast(career, club.id, 1)[0];
  return <section className="panel owner-governance">
    <header><div><p className="eyebrow">OWNERSHIP CONTROL</p><h2>{section}</h2></div><label>Club<select className="field-select" value={club.id} onChange={e => { setSelected(e.target.value); setCandidate(""); setDraft(null); setTicket(null); }}>{clubs.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label></header>
    {section === "Governance" && <>
      <p>Appoint directors to oversee the club. Replacing a director incurs settlement and signing costs.</p>
      <div className="owner-brief-list">{OWNER_BOARD_ROLES.map(r => { const person = club.board?.find(p => p.role === r); return <article key={r}><div><strong>{r}</strong><small>{person?.name ?? "Vacant"}</small></div><div><small>Ability</small><strong>{person?.ability ?? "—"}</strong></div><button className="button button-secondary" onClick={() => { setRole(r); setCandidate(""); }}>Review candidates</button></article>; })}</div>
      <div className="owner-form-grid"><label>Board role<select className="field-select" value={role} onChange={e => { setRole(e.target.value as OwnerBoardRole); setCandidate(""); }}>{OWNER_BOARD_ROLES.map(r => <option key={r}>{r}</option>)}</select></label><label>Available candidates<select className="field-select" value={candidate} onChange={e => setCandidate(e.target.value)}><option value="">Select a director</option>{candidates.map(c => <option key={c.id} value={c.id}>{c.name} · {c.ability} · {money(c.wage)}/wk</option>)}</select></label></div>
      {chosen && <p>Estimated appointment cost {money(appointmentCost)}. Payroll reserve must remain funded.</p>}
      <button className="button button-primary" disabled={!chosen || club.balance - appointmentCost < getOwnerReserve(career, club.id, saved.reserveMonths)} onClick={() => { setCareer(appointOwnerDirector(career, club.id, role, candidate)); setCandidate(""); }}>Appoint director</button>
    </>}
    {section === "Investment Strategy" && <>
      <p>Set the club’s annual priorities and distribution policy. Dividends are paid at season review only from eligible profits and cash above the reserve.</p>
      <div className="owner-form-grid"><label>Strategic priority<select className="field-select" value={policy.priority} onChange={e => update({ priority: e.target.value as OwnerClubPolicy["priority"] })}>{priorities.map(p => <option key={p}>{p}</option>)}</select></label>
      <label>Payroll reserve (months)<select className="field-select" value={policy.reserveMonths} onChange={e => update({ reserveMonths: Number(e.target.value) })}>{Array.from({length: 12}, (_, i) => <option key={i} value={i+1}>{i+1} months</option>)}</select></label>
      <label>Profit distribution ceiling<select className="field-select" value={policy.dividendPercent} onChange={e => update({ dividendPercent: Number(e.target.value) })}>{[0,5,10,15,20].map(n => <option key={n} value={n}>{n}%</option>)}</select></label></div>
      <p>Required reserve {money(reserve)} · Cash above reserve {money(Math.max(0, club.balance - reserve))}</p>
      <h3>Capital Injection</h3>
      <p>Allocate owner funds between debt repayment and unrestricted club cash.</p>
      <div className="owner-form-grid"><label>Investment (£)<input className="text-input" type="number" min={100000} step={100000} value={capitalDraft.amount} onChange={e => setCapitalDraft({ ...capitalDraft, amount: Number(e.target.value) })} /></label>
      <label>Debt repayment (%)<input type="range" min={0} max={100} value={capitalDraft.debt} onChange={e => setCapitalDraft({ ...capitalDraft, debt: Number(e.target.value) })} /><small>{capitalDraft.debt}%</small></label>
      </div>
      <p>Owner funds {money(owner.capital)} · Remaining funds go to club cash.</p>
      <button className="button button-primary" disabled={capitalDraft.amount < 100000 || capitalDraft.amount > owner.capital} onClick={() => setCareer(allocateOwnerCapital(career, club.id, capitalDraft.amount, capitalDraft.debt, 0))}>Inject capital</button>
      <button className="button button-primary" onClick={() => { setCareer(setOwnerClubPolicy(career, club.id, policy)); setDraft(null); }}>Save investment policy</button>
    </>}
    {section === "Commercial Strategy" && <>
      <p>Review commercial rights and approve available sponsorship proposals. Existing contracts remain in force.</p>
      <div className="owner-brief-list">{(club.sponsorContracts ?? []).map(c => <article key={c.id}><div><strong>{c.company}</strong><small>{c.slot} rights · {c.yearsRemaining} years remaining</small></div><strong>{money(c.annual)}/yr</strong></article>)}</div>
      <h3>Available proposals</h3><div className="owner-brief-list">{getOwnerSponsorOffers(career, club.id).map(o => { const terms = sponsorDraft[o.id] ?? { annual: o.annual, years: o.years }; const response = owner.sponsorNegotiations?.[o.id]?.season === career.season ? owner.sponsorNegotiations[o.id] : undefined; return <article key={o.id}><div><strong>{o.company}</strong><small>{o.slot} · {o.years} years · {money(o.signingBonus)} signing bonus</small></div><strong>{money(o.annual)}/yr</strong><div className="owner-sponsor-terms"><label>Annual fee<input className="text-input" type="number" min={1} value={terms.annual} onChange={e => setSponsorDraft({ ...sponsorDraft, [o.id]: { ...terms, annual: Number(e.target.value) } })} /></label><label>Years<input className="text-input" type="number" min={1} max={5} value={terms.years} onChange={e => setSponsorDraft({ ...sponsorDraft, [o.id]: { ...terms, years: Number(e.target.value) } })} /></label></div>
      {response && <small>{response.status === "Accepted" ? "Revised terms accepted · " + money(response.annual) + "/yr" : "Revised terms declined"}</small>}
      {!response && <button className="button button-secondary" onClick={() => setCareer(negotiateOwnerSponsor(career, club.id, o.id, terms.annual, terms.years))}>Negotiate</button>}
      <button className="button button-primary" disabled={response?.status === "Declined"} onClick={() => setCareer(approveOwnerSponsor(career, club.id, o.id))}>Approve deal</button></article>; })}</div>
      {!getOwnerSponsorOffers(career, club.id).length && <p>All commercial rights are currently contracted.</p>}
    </>}
    {section === "Capital Projects" && <>
      <p>Fund a facility improvement from club cash. Construction completes at the next season review and must preserve the payroll reserve.</p>
      <h3>Stadium Projects</h3>
      {club.stadium.project && <p>Under construction · {club.stadium.project.name} · {club.stadium.project.weeksLeft} weeks remaining</p>}
      <div className="owner-brief-list">{(["Pitch renewal", "Floodlight upgrade", "Seating expansion"] as OwnerGroundInvestment[]).map(kind => { const quote = getOwnerGroundInvestment(career, club.id, kind); if (!quote) return <article key={kind}><div><strong>{kind}</strong><small>No further upgrade available</small></div></article>; return <article key={kind}><div><strong>{kind}</strong><small>{money(quote.cost)} · {quote.weeks} weeks · {money(getConstructionFunding(quote.cost, club.balance, getOwnerReserve(career, club.id, saved.reserveMonths)).deposit)} deposit</small></div><button className="button button-secondary" disabled={Boolean(club.stadium.project) || !getConstructionFunding(quote.cost, club.balance, getOwnerReserve(career, club.id, saved.reserveMonths)).canCommission} onClick={() => setCareer(fundOwnerGroundInvestment(career, club.id, kind))}>Approve works</button></article>; })}</div>
      <h3>Football Facilities</h3>
      <div className="owner-brief-list">{(["academyLevel", "trainingLevel", "scoutLevel"] as const).map(f => { const cost = getClubFacilityUpgradeCost(club[f], f); const active = owner.capitalProjects?.find(p => p.clubId === club.id && p.facility === f && p.status === "Funded"); return <article key={f}><div><strong>{f === "academyLevel" ? "Academy" : f === "trainingLevel" ? "Training Centre" : "Scouting Department"}</strong><small>Level {club[f]} · {active ? "Funded for season " + active.completionSeason : money(cost)}</small></div>{active ? <button className="button button-secondary" onClick={() => setCareer(cancelOwnerCapitalProject(career, active.id))}>Cancel project · 80% refund</button> : <button className="button button-primary" disabled={club[f] >= 20 || club.balance - cost < getOwnerReserve(career, club.id, saved.reserveMonths)} onClick={() => setCareer(fundOwnerCapitalProject(career, club.id, f))}>Fund upgrade</button>}</article>; })}</div>
    </>}
    {section === "Supporter Relations" && <>
      <p>Set admission prices and monitor how different supporter groups respond to ownership decisions.</p>
      <div className="owner-form-grid"><label>Ticket price (£)<input className="text-input" type="number" min={4} max={80} value={ticket ?? club.ticketPrice ?? getLocalStandardTicketPrice(club)} onChange={e => setTicket(Number(e.target.value))} /></label><article className="owner-risk-stat"><small>Local reference price</small><strong>{money(getLocalStandardTicketPrice(club))}</strong></article></div>
      <button className="button button-primary" disabled={ticket === null || !Number.isFinite(ticket)} onClick={() => { if (ticket !== null) setCareer(setOwnerTicketPrice(career, club.id, ticket)); setTicket(null); }}>Set ticket price</button>
      <h3>Supporter Groups</h3><div className="owner-brief-list">{(club.supporterGroups ?? []).map(g => <article key={g.id}><div><strong>{g.name}</strong><small>{g.followers.toLocaleString("en-GB")} supporters · Price sensitivity {g.priceSensitivity}</small></div><strong>{g.ownershipApproval ?? club.supporterConfidence}/100</strong></article>)}</div>
    </>}
    {section === "Portfolio Risk" && <>
      <p>Monitor financial compliance, liquidity, leverage and competition conflicts across your holdings.</p>
      <div className="owner-form-grid">{[["Compliance", compliance.status], ["Club valuation", money(getClubMarketValue(career, club.id))], ["Cash", money(club.balance)], ["Club debt", money(club.debt)], ["Payroll reserve", money(getOwnerReserve(career, club.id, saved.reserveMonths))], ["Squad cost ratio", (compliance.squadCostRatio * 100).toFixed(1) + "% / " + (compliance.squadCostLimit * 100).toFixed(0) + "% limit"], ["Projected annual net", money(forecast.net)], ["Owner loans", money((owner.loans ?? []).filter(l => l.clubId === club.id).reduce((n,l) => n + l.outstandingBalance, 0))]].map(([label,value]) => <article key={label} className="owner-risk-stat"><small>{label}</small><strong>{value}</strong></article>)}</div>
      <h3>Annual Operating Breakdown</h3>
      <div className="owner-form-grid"><div><h4>Income</h4><div className="owner-brief-list">{Object.entries(forecast.incomeBreakdown).map(([key, value]) => <article key={key}><span>{key.replace(/([A-Z])/g, " $1")}</span><strong>{money(value)}</strong></article>)}</div></div>
      <div><h4>Expenditure</h4><div className="owner-brief-list">{Object.entries(forecast.expenditureBreakdown).map(([key, value]) => <article key={key}><span>{key.replace(/([A-Z])/g, " $1")}</span><strong>{money(value)}</strong></article>)}</div></div></div>
      <h3>Secured Finance</h3>
      <div className="owner-brief-list">{(owner.loans ?? []).filter(l => l.clubId === club.id && l.outstandingBalance > 0).map(l => <article key={l.id}><div><strong>{l.clubName}</strong><small>{money(l.outstandingBalance)} outstanding · {(l.annualInterestRate * 100).toFixed(1)}% · {l.status}</small></div><label>Principal payment (£)<input className="text-input" type="number" min={1} max={Math.min(l.outstandingBalance, owner.capital)} value={loanPayment[l.id] ?? 0} onChange={e => setLoanPayment({ ...loanPayment, [l.id]: Number(e.target.value) })} /></label><button className="button button-secondary" disabled={!(loanPayment[l.id] > 0) || loanPayment[l.id] > owner.capital || loanPayment[l.id] > l.outstandingBalance} onClick={() => { setCareer(repayOwnerLoan(career, l.id, loanPayment[l.id])); setLoanPayment({ ...loanPayment, [l.id]: 0 }); }}>Pay principal</button></article>)}</div>
      {!(owner.loans ?? []).some(l => l.clubId === club.id && l.outstandingBalance > 0) && <p>No secured acquisition loans for this club.</p>}
      <h3>Competition Integrity</h3>
      <div className="owner-brief-list">{clubs.map(c => { const conflicts = [...clubs, ...(owner.minorityHoldings ?? []).map(h => career.clubs.find(x => x.id === h.clubId)).filter((x): x is NonNullable<typeof x> => Boolean(x))].filter(other => other.id !== c.id && other.country.trim().toLowerCase() === c.country.trim().toLowerCase()); return <article key={c.id}><div><strong>{c.name}</strong><small>{c.leagueId.replaceAll("-", " ")}</small></div><strong>{conflicts.length ? "Review required" : "One holding in country"}</strong></article>; })}</div>
      <p>{compliance.sanction ? "Active sanction: " + compliance.sanction.reason : "No active financial sanction."} Competition integrity is checked during takeover approval.</p>
    </>}
  </section>;
}
