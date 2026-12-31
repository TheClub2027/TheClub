"use client";
import { useState } from "react";
import { getClubFinancialForecast } from "@/lib/game";
import type { Career } from "@/lib/game";
import { getOwnershipBrief, getBusinessExecutiveVotes, getNamingRightsOffers, acceptNamingRights, getBusinessShareholderVote, resolveBusinessInvestigation, answerExecutiveInterview, executiveInterviewScore, EXECUTIVE_QUESTIONS, negotiateBusinessBid, getBusinessValuationHistory, getBusinessCredit, drawBusinessCredit, repayBusinessCredit, getExecutiveInterview, stressBusiness, refinanceBusinessLoan, renewBusinessExecutive, EXECUTIVE_ROLES, executiveCandidates, clubExecutiveCandidates, getOwnerBusiness, businessMetrics, saveBusinessPlan, hireBusinessExecutive, dismissBusinessExecutive, getBusinessProposals, decideBusinessProposal, setBusinessInsurance, resolveBusinessRisk, markBusinessInboxRead, requestBusinessBids, rejectBusinessBid, acceptBusinessBid, issueBusinessShares, buyBusinessShares, type BusinessPlan, type ExecutiveRole } from "@/lib/owner-business";

const money = (n: number) => "£" + Math.round(n).toLocaleString("en-GB");
const sections = ["Strategy Centre", "Executive Team", "Board Decisions", "Banking & Risk", "Development", "Shareholders", "Sale Market", "Executive Inbox"] as const;
type Section = typeof sections[number];

export default function OwnerBusinessOffice({ career, setCareer }: { career: Career; setCareer: (c: Career) => void }) {
  const [section, setSection] = useState<Section>("Strategy Centre");
  const [selected, setSelected] = useState(career.clubId);
  const [planDraft, setPlanDraft] = useState<{ id: string; plan: BusinessPlan } | null>(null);
  const [role, setRole] = useState<ExecutiveRole>("Chief Executive");
  const [candidate, setCandidate] = useState("");
  const [years, setYears] = useState(3);
  const [bidAsks, setBidAsks] = useState<Record<string,number>>({});
  const [creditAmount, setCreditAmount] = useState(100000);
  const [scenario, setScenario] = useState<"Relegation" | "Sponsor loss" | "Attendance decline">("Relegation");
  const [coverage, setCoverage] = useState<number | null>(null);
  const [investor, setInvestor] = useState("trust");
  const [shares, setShares] = useState(5);
  const owner = career.ownershipCareer;
  if (!owner) return null;
  const ids = owner.ownedClubIds;
  const id = ids.includes(selected) ? selected : ids[0];
  const club = career.clubs.find(x => x.id === id);
  const b = getOwnerBusiness(career,id);
  const m = businessMetrics(career,id);
  if (!club || !b || !m) return null;
  const plan = planDraft?.id === id ? planDraft.plan : b.plan;
  const update = (p: Partial<BusinessPlan>) => setPlanDraft({ id, plan: { ...plan, ...p } });
  const chosen = clubExecutiveCandidates(career,id,role).find(e => e.id === candidate);
  const interview = b.interview?.role === role && b.interview.candidateId === candidate && b.interview.season === career.season ? b.interview : null;
  const interviewScore = executiveInterviewScore(career,id,role,candidate);
  const run = (next: Career) => setCareer(next);
  const proposals = [...getBusinessProposals(career,id).filter(p => !b.proposals.some(x => x.id === p.id)), ...b.proposals];
  return <section className="panel owner-governance owner-business">
    <header><div><p className="eyebrow">OWNER BUSINESS OFFICE</p><h2>Business Control Centre</h2></div>
      <label>Club<select className="field-select" value={id} onChange={e => { setSelected(e.target.value); setPlanDraft(null); setCandidate(""); setCoverage(null); }}>{ids.map(k => <option key={k} value={k}>{career.clubs.find(x => x.id === k)?.name}</option>)}</select></label></header>
    <nav className="owner-office-tabs" aria-label="Business office">{sections.map(s => <button key={s} aria-current={section === s ? "page" : undefined} onClick={() => setSection(s)}>{s}</button>)}</nav>
    {section === "Strategy Centre" && <>
      <div className="owner-briefing-heading"><div><p className="eyebrow">BOARD BRIEFING</p><h3>Priorities &amp; Decisions</h3></div><span>Season {career.season}</span></div>
      <div className="owner-priority-grid">{getOwnershipBrief(career,id).map((item,i) => <article className="owner-priority-card" key={i}><span className={"owner-priority-tag priority-"+item.level.toLowerCase().replace(" ","-")}>{item.level}</span><h4>{item.title}</h4><p>{item.detail}</p><button className="button button-secondary" onClick={() => setSection(item.section)}>Review {item.section}</button></article>)}</div>
      <div className="owner-form-grid">{[["Club valuation",money(m.valuation)],["Operating margin",m.margin.toFixed(1)+"%"],["Wage / revenue",m.wageRatio.toFixed(1)+"%"],["Cash reserve",money(m.reserve)],["Risk score",m.risk+"/100"],["Debt",money(m.debt)]].map(([k,v]) => <article key={k} className="owner-risk-stat"><small>{k}</small><strong>{v}</strong></article>)}</div>
      <h3>Business Plan</h3><p>Set measurable targets for the next three to five seasons.</p>
      <div className="owner-form-grid">{([["horizon","Planning horizon (years)"],["targetMargin","Operating margin (%)"],["targetWageRatio","Wage ratio ceiling (%)"],["targetPosition","Target league position"],["academyTarget","Academy level target"],["reserveMonths","Cash reserve (months)"]] as const).map(([key,label]) => <label key={key}>{label}<input className="text-input" type="number" value={plan[key]} onChange={e => update({ [key]: Number(e.target.value) })} /></label>)}</div>
      <button className="button button-primary" onClick={() => { run(saveBusinessPlan(career,id,plan)); setPlanDraft(null); }}>Save business plan</button>
      <h3>Financial Outlook</h3><div className="owner-brief-list">{getClubFinancialForecast(career,id,plan.horizon).map((year,i) => <article key={i}><strong>Year {year.year}</strong><span>Income {money(year.income)} · Expenditure {money(year.expenditure)}</span></article>)}</div>
      <h3>Valuation History</h3><div className="owner-brief-list">{getBusinessValuationHistory(career,id).map((v,i) => <article key={i}><strong>Season {v.season}</strong><span>{money(v.valuation)}</span></article>)}</div>
      <h3>Annual Reviews</h3><div className="owner-brief-list">{b.reports.length ? [...b.reports].reverse().map(r => <article key={r.season}><strong>Season {r.season}</strong><span>Margin {r.margin.toFixed(1)}% · Wage ratio {r.wageRatio.toFixed(1)}% · Risk {r.risk}/100</span></article>) : <p>Reports appear after the season review.</p>}</div>
    </>}
    {section === "Executive Team" && <>
      <p>Review executive performance, contracts, wages and bonuses. Appointments require sufficient club cash reserves.</p>
      <div className="owner-brief-list">{EXECUTIVE_ROLES.map(r => { const e=b.executives.find(x => x.role===r); return <article key={r}><div><strong>{r}</strong><small>{e ? e.name+" · "+money(e.wage)+"/wk · Until season "+e.endSeason : "Vacant"}</small></div><span>{e ? e.performance+"/100 performance" : ""}</span>{e && <><button className="button button-secondary" onClick={() => run(renewBusinessExecutive(career,id,r,2))}>Renew 2 years</button><button className="button button-secondary" onClick={() => run(dismissBusinessExecutive(career,id,r))}>Dismiss</button></>}<button className="button button-secondary" onClick={() => { setRole(r); setCandidate(""); }}>Shortlist</button></article>; })}</div>
      <div className="owner-form-grid"><label>Role<select className="field-select" value={role} onChange={e => { setRole(e.target.value as ExecutiveRole); setCandidate(""); }}>{EXECUTIVE_ROLES.map(r => <option key={r}>{r}</option>)}</select></label>
      <label>Candidate<select className="field-select" value={candidate} onChange={e => setCandidate(e.target.value)}><option value="">Select candidate</option>{clubExecutiveCandidates(career,id,role).map(e => <option key={e.id} value={e.id}>{e.name} · {e.competence} ability · {money(e.wage)}/wk</option>)}</select></label>
      <label>Contract years<input className="text-input" type="number" min={1} max={5} value={years} onChange={e => setYears(Number(e.target.value))} /></label></div>
      {chosen && <div className="owner-brief-list">{getExecutiveInterview(career,id,role,candidate)?.map(q => <article key={q.topic}><strong>{q.topic}</strong><span>{Math.round(q.score)}/100 interview assessment</span></article>)}</div>}
      {chosen && <p>Influence {chosen.influence}/100 · Signing cost {money(chosen.wage*4)} plus outgoing settlement.</p>}
      {chosen && (interview?.answers.length ?? 0) < EXECUTIVE_QUESTIONS.length && (() => { const q = EXECUTIVE_QUESTIONS[interview?.answers.length ?? 0]; return <div className="owner-executive-brief"><h3>Interview · {q.question}</h3><div className="owner-brief-list">{q.answers.map((a,i) => <button key={a} className="button button-secondary" onClick={() => run(answerExecutiveInterview(career,id,role,candidate,i))}>{a}</button>)}</div></div>; })()}
      {interviewScore !== null && <p>Interview assessment · {interviewScore}/100</p>}
      <button className="button button-primary" disabled={!chosen || interviewScore === null || interviewScore < 50} onClick={() => { run(hireBusinessExecutive(career,id,role,candidate,years)); setCandidate(""); }}>Appoint executive</button>
    </>}
    {(section === "Board Decisions" || section === "Development") && <>
      <p>Directors propose projects with costs, expected returns, delivery times and risk. Approval commits club cash immediately.</p>
      {section === "Development" && <><h3>Stadium Naming Rights</h3>{b.namingRights && <p>{b.namingRights.name} · Until season {b.namingRights.expires}</p>}<div className="owner-brief-list">{getNamingRightsOffers(career,id).map(o => <article key={o.name}><div><strong>{o.name}</strong><small>{money(o.annual)}/year · {o.years} years</small></div><button className="button button-secondary" onClick={() => run(acceptNamingRights(career,id,o.name))}>Accept offer</button></article>)}</div></>}
      <div className="owner-brief-list">{proposals.filter(p => section === "Board Decisions" || ["Commercial","Retail","Training","Academy","Property","Community"].includes(p.area)).map(p => <article key={p.id}><div><strong>{p.title}</strong><small>{p.area} · {p.sponsor} · {p.status}</small><small>Cost {money(p.cost)} · Annual return {money(p.annualReturn)} · Risk {p.risk}/100 · {p.duration} years</small>
      {getBusinessShareholderVote(career,id,p.id).map(v => <small key={v.name}>{v.name} · {v.votes} votes · {v.reason}</small>)}
      {getBusinessExecutiveVotes(career,id,p.id).map(v => <small key={v.role}>{v.role} · {v.support ? "Supports" : "Raises concerns"} · {v.reason}</small>)}</div>
      {p.status === "Pending" && <><button className="button button-secondary" onClick={() => run(decideBusinessProposal(career,id,p.id,false))}>Reject</button><button className="button button-primary" disabled={m.cash-p.cost < m.reserve} onClick={() => run(decideBusinessProposal(career,id,p.id,true))}>Approve</button></>}</article>)}</div>
    </>}
    {section === "Banking & Risk" && <>
      <div className="owner-form-grid">{[["Cash",money(m.cash)],["Required reserve",money(m.reserve)],["Risk exposure",m.risk+"/100"],["Annual insurance premium",money(b.insurance)]].map(([k,v]) => <article key={k} className="owner-risk-stat"><small>{k}</small><strong>{v}</strong></article>)}</div>
      <h3>Financial Stress Test</h3><label>Scenario<select className="field-select" value={scenario} onChange={e => setScenario(e.target.value as typeof scenario)}>{(["Relegation","Sponsor loss","Attendance decline"] as const).map(x => <option key={x}>{x}</option>)}</select></label>
      {(() => { const stress = stressBusiness(career,id,scenario); return stress && <div className="owner-form-grid"><article className="owner-risk-stat"><small>Income at risk</small><strong>{money(stress.lostIncome)}</strong></article><article className="owner-risk-stat"><small>Stressed margin</small><strong>{stress.margin.toFixed(1)}%</strong></article><article className="owner-risk-stat"><small>Projected cash</small><strong>{money(stress.closingCash)}</strong></article><article className="owner-risk-stat"><small>Reserve shortfall</small><strong>{money(stress.reserveShortfall)}</strong></article><p>Illustrative annual assumptions · {stress.losses.map(d => d.label+" −"+d.percent+"% ("+money(d.amount)+")").join(" · ")}. Other costs and income stay unchanged.</p></div>; })()}
      <h3>Club Credit Facility</h3>
      {(() => { const credit = getBusinessCredit(career,id); return credit && <><p>Limit {money(credit.limit)} · Drawn {money(credit.drawn)} · {(credit.rate*100).toFixed(1)}% annual interest · Maturity season {credit.maturity}</p>
      <label>Amount (£)<input className="text-input" type="number" min={1} value={creditAmount} onChange={e => setCreditAmount(Number(e.target.value))} /></label>
      <div className="owner-brief-actions"><button className="button button-secondary" disabled={creditAmount <= 0 || creditAmount > credit.limit-credit.drawn} onClick={() => run(drawBusinessCredit(career,id,creditAmount))}>Draw credit</button><button className="button button-secondary" disabled={creditAmount <= 0 || creditAmount > credit.drawn || creditAmount > m.cash} onClick={() => run(repayBusinessCredit(career,id,creditAmount))}>Repay credit</button></div></>; })()}
      <h3>Acquisition Lending</h3><div className="owner-brief-list">{(owner.loans ?? []).filter(l => l.clubId === id && l.outstandingBalance > 0).map(l => <article key={l.id}><div><strong>{money(l.outstandingBalance)}</strong><small>{(l.annualInterestRate*100).toFixed(1)}% · {l.termSeasonsRemaining} seasons · {l.status}</small></div><button className="button button-secondary" disabled={owner.reputation < 60 || l.status === "arrears" || l.termSeasonsRemaining >= 7 || owner.capital < Math.ceil(l.outstandingBalance*.02)} onClick={() => run(refinanceBusinessLoan(career,l.id))}>Refinance · 2% fee</button></article>)}</div>
      <h3>Insurance</h3><label>Property loss coverage (%)<input type="range" min={0} max={100} value={coverage ?? b.insuredValue} onChange={e => setCoverage(Number(e.target.value))} />{coverage ?? b.insuredValue}%</label>
      <button className="button button-secondary" onClick={() => { if (coverage !== null) run(setBusinessInsurance(career,id,coverage)); setCoverage(null); }} disabled={coverage === null}>Save cover</button>
      <h3>Risk Register</h3><div className="owner-brief-list">{b.risks.length ? b.risks.map(r => <article key={r.id}><div><strong>{r.title}</strong><small>{r.detail} · {money(r.cost)} · {r.status}</small></div>{r.status === "Open" && (r.title === "Regulatory review" ? <button className="button button-primary" onClick={() => run(resolveBusinessInvestigation(career,id,r.id))}>Commission audit</button> : <><button className="button button-secondary" onClick={() => run(resolveBusinessRisk(career,id,r.id,false))}>Settle</button><button className="button button-primary" onClick={() => run(resolveBusinessRisk(career,id,r.id,true))}>Mitigate</button></>)}</article>) : <p>No recorded incidents. Risks are reviewed at season end.</p>}</div>
      <h3>Reputation</h3><div className="owner-form-grid">{Object.entries(b.reputation).map(([k,v]) => <article className="owner-risk-stat" key={k}><small>{k}</small><strong>{v}/100</strong></article>)}</div>
    </>}
    {section === "Shareholders" && <>
      <div className="owner-brief-list">{b.investors.map(i => <article key={i.id}><div><strong>{i.name}</strong><small>{i.shares}% shares · {i.influence}% voting influence · Satisfaction {i.satisfaction}/100</small>{i.lastMatchReview && <small>Last match review · {i.lastMatchReview.reason}</small>}</div></article>)}</div>
      <div className="owner-form-grid"><label>Investor<select className="field-select" value={investor} onChange={e => setInvestor(e.target.value)}>{b.investors.filter(i => i.id !== "owner").map(i => <option key={i.id} value={i.id}>{i.name}</option>)}</select></label><label>Percentage points<input className="text-input" type="number" min={1} max={24} value={shares} onChange={e => setShares(Number(e.target.value))} /></label></div>
      <div className="owner-brief-actions"><button className="button button-primary" onClick={() => run(issueBusinessShares(career,id,investor,shares))}>Issue shares</button><button className="button button-secondary" onClick={() => run(buyBusinessShares(career,id,investor,shares))}>Buy back shares</button></div>
    </>}
    {section === "Sale Market" && <>
      <p>Invite indicative bids. A controlling club can be sold once another controlling holding remains in the portfolio.</p>
      <button className="button button-secondary" onClick={() => run(requestBusinessBids(career,id))}>Invite buyers</button>
      <div className="owner-brief-list">{b.bids.map(bid => <article key={bid.id}><div><strong>{bid.buyer}</strong><small>{money(bid.offer)} · {bid.status}</small></div>{bid.status === "Open" && <><label>Counter price (£)<input className="text-input" type="number" value={bidAsks[bid.id] ?? bid.offer} onChange={e => setBidAsks({ ...bidAsks, [bid.id]: Number(e.target.value) })} /></label><button className="button button-secondary" onClick={() => run(negotiateBusinessBid(career,id,bid.id,bidAsks[bid.id] ?? bid.offer))}>Negotiate</button><button className="button button-secondary" onClick={() => run(rejectBusinessBid(career,id,bid.id))}>Reject</button><button className="button button-primary" disabled={ids.length < 2} onClick={() => { if (window.confirm("Complete this club sale?")) run(acceptBusinessBid(career,id,bid.id)); }}>Accept bid</button></>}</article>)}</div>
    </>}
    {section === "Executive Inbox" && <>
      <div className="owner-brief-list">{(owner.business?.inbox ?? []).filter(x => x.clubId===id).length ? (owner.business?.inbox ?? []).filter(x => x.clubId===id).map(x => <article key={x.id}><div><strong>{x.title}</strong><small>{x.detail}</small></div><button className="button button-secondary" disabled={x.read} onClick={() => run(markBusinessInboxRead(career,x.id))}>{x.read ? "Read" : "Mark read"}</button></article>) : <p>No executive messages yet.</p>}</div>
    </>}
  </section>;
}
