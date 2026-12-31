import type { Career, Club } from "./game";
import { getClubFinancialForecast, getClubMarketValue, getClubWeeklyPayroll, getOwnerReserve, sellOwnershipClub } from "./game";
import { investorMatchResponse, stakeholderTraits, type StakeholderMatchEvidence } from "./football-stakeholders";

export type ExecutiveRole = "Chief Executive" | "Finance Director" | "Sporting Director" | "Commercial Director" | "Operations Director";
export const EXECUTIVE_ROLES: ExecutiveRole[] = ["Chief Executive", "Finance Director", "Sporting Director", "Commercial Director", "Operations Director"];
export type Executive = { id: string; name: string; role: ExecutiveRole; competence: number; influence: number; wage: number; endSeason: number; performance: number; bonus: number; reviewedSeason?: number };
export type BusinessPlan = { horizon: number; targetMargin: number; targetWageRatio: number; targetPosition: number; academyTarget: number; transferLimit: number; reserveMonths: number; startSeason: number };
export type Investor = { id: string; name: string; shares: number; influence: number; satisfaction: number; lastMatchReview?: { fixtureId: string; date: string; reason: string } };
export type BusinessProposal = { id: string; clubId: string; title: string; area: string; sponsor: ExecutiveRole; cost: number; annualReturn: number; risk: number; duration: number; status: "Pending" | "Approved" | "Rejected" | "Completed"; createdSeason: number; completionSeason?: number; votes?: { role: ExecutiveRole; support: boolean; reason: string }[] };
export type BusinessRisk = { id: string; clubId: string; title: string; detail: string; cost: number; probability: number; insured: boolean; status: "Open" | "Resolved"; season: number };
export type BusinessBid = { id: string; clubId: string; buyer: string; offer: number; season: number; status: "Open" | "Rejected" | "Accepted" };
export type BusinessClub = { namingRights?: { name: string; annual: number; expires: number; original: string }; interview?: ExecutiveInterview; credit?: BusinessCredit; plan: BusinessPlan; executives: Executive[]; investors: Investor[]; proposals: BusinessProposal[]; risks: BusinessRisk[]; bids: BusinessBid[]; insurance: number; insuredValue: number; commercialIncome: number; annualCommitted: number; transferSpend: number; spendSeason: number; reputation: { supporters: number; lenders: number; sponsors: number; regulators: number; peers: number }; lastReview?: number; lastQuarter?: string; reviewedMatchIds?: string[]; reports: { season: number; valuation: number; margin: number; wageRatio: number; executiveCost: number; commercial: number; risk: number }[] };
export type OwnerBusiness = { clubs: Record<string, BusinessClub>; inbox: { id: string; clubId: string; title: string; detail: string; read: boolean }[] };

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const money = (n: number) => "£" + Math.round(n).toLocaleString("en-GB");
export function clubExecutiveCandidates(c: Career, id: string, role: ExecutiveRole) {
  return executiveCandidates(id,role,c.clubs.find(club => club.id === id)?.reputation ?? 45);
}
function seed(text: string) { let n = 2166136261; for (const c of text) n = Math.imul(n ^ c.charCodeAt(0), 16777619); return n >>> 0; }
function owned(c: Career, id: string) { return Boolean(c.ownershipCareer?.ownedClubIds.includes(id) && c.clubs.some(x => x.id === id)); }

/** Settle external shareholders' reactions on the match simulation's private career copy. */
export function reviewBusinessMatch(c: Career, id: string, fixtureId: string, date: string, opponent: string, evidence: StakeholderMatchEvidence) {
  if (!owned(c, id)) return;
  const initial = getOwnerBusiness(c, id)!;
  if (initial.reviewedMatchIds?.includes(fixtureId)) return;
  if (!initial.investors.some(i => i.id !== "owner" && i.shares > 0 && i.lastMatchReview?.fixtureId !== fixtureId)) return;
  const owner = c.ownershipCareer!;
  owner.business ??= { clubs: {}, inbox: [] };
  const business = owner.business.clubs[id] ??= structuredClone(initial);
  business.reviewedMatchIds = [...(business.reviewedMatchIds ?? []), fixtureId].slice(-100);
  for (const investor of business.investors) {
    if (investor.id === "owner" || investor.shares <= 0 || investor.lastMatchReview?.fixtureId === fixtureId) continue;
    investor.satisfaction = investorMatchResponse(`${id}:investor:${investor.id}`, investor.name, investor.satisfaction, evidence);
    const outcome = evidence.result === "win" ? "Victory" : evidence.result === "draw" ? "Draw" : "Defeat";
    const reason = `${outcome} against ${opponent}${evidence.xg != null && evidence.xga != null ? `, ${evidence.xg.toFixed(1)}–${evidence.xga.toFixed(1)} xG` : ""}.`;
    investor.lastMatchReview = { fixtureId, date, reason };
  }
}
export function executiveCandidates(clubId: string, role: ExecutiveRole, reputation = 55): Executive[] {
  const first = ["Alex","Morgan","Samir","Jordan","Casey","Taylor","Dylan","Riley","Amira","Noah","Hana","Eleanor","Tariq","Maya","Lewis","Sofia"];
  const last = ["Mercer","Ellis","Patel","Hughes","Bennett","Brooks","Foster","Shaw","Reed","Khan","Clarke","Morgan","Costa","Diallo","Novak","Wells"];
  return Array.from({ length: 5 }, (_, i) => {
    const n = seed(clubId + role + i);
    const ceiling = Math.min(97, 27 + reputation * .75);
    const competence = Math.max(25, Math.round(ceiling - 2 - n % 15));
    const name = first[n % first.length] + " " + last[(n >>> 8) % last.length];
    return { id: role + "-" + i, name, role, competence, influence: Math.max(15, Math.min(98,competence - 9 + (n >>> 7) % 19)), wage: Math.round((competence * 65 + i * 130) / 50) * 50, endSeason: 0, performance: 50, bonus: 0 };
  });
}
export function getOwnerBusiness(c: Career, id: string): BusinessClub | null {
  if (!owned(c, id)) return null;
  const existing = c.ownershipCareer?.business?.clubs[id];
  if (existing) return existing;
  const club = c.clubs.find(x => x.id === id)!;
  return {
    plan: { horizon: 5, targetMargin: 5, targetWageRatio: 65, targetPosition: club.targetPosition, academyTarget: Math.min(20, club.academyLevel + 2), transferLimit: Math.max(100000, Math.round(club.transferBudget * .2)), reserveMonths: 3, startSeason: c.season },
    executives: EXECUTIVE_ROLES.map(role => ({ ...clubExecutiveCandidates(c, id, role)[0], endSeason: c.season + 2 })),
    investors: [{ id: "owner", name: c.ownershipCareer!.ownerName, shares: 100, influence: 100, satisfaction: 65 }, { id: "trust", name: club.city + " Supporters Trust", shares: 0, influence: 0, satisfaction: club.supporterConfidence }, { id: "partners", name: club.city + " Investment Partners", shares: 0, influence: 0, satisfaction: 60 }],
    proposals: [], risks: [], bids: [], insurance: 0, insuredValue: 0, commercialIncome: 0, annualCommitted: 0, transferSpend: 0, spendSeason: c.season,
    reputation: { supporters: club.supporterConfidence, lenders: 65, sponsors: 60, regulators: 70, peers: c.ownershipCareer!.reputation }, reports: []
  };
}
function mutate(c: Career, id: string, action: (b: BusinessClub, club: Club, next: Career) => boolean): Career {
  if (!owned(c, id)) return c;
  const next = structuredClone(c);
  const owner = next.ownershipCareer!;
  owner.business ??= { clubs: {}, inbox: [] };
  owner.business.clubs[id] ??= structuredClone(getOwnerBusiness(c, id)!);
  const club = next.clubs.find(x => x.id === id)!;
  return action(owner.business.clubs[id], club, next) ? next : c;
}
function log(c: Career, id: string, title: string, detail: string, amount = 0) {
  const o = c.ownershipCareer!;
  o.history.unshift({ id: "business-" + id + "-" + c.season + "-" + o.history.length, season: c.season, clubId: id, clubName: c.clubs.find(x => x.id === id)!.name, kind: "Governance", title, detail, amount });
}
export function businessMetrics(c: Career, id: string) {
  const club = c.clubs.find(x => x.id === id);
  const b = getOwnerBusiness(c, id);
  if (!club || !b) return null;
  const f = getClubFinancialForecast(c, id, 1)[0];
  const payroll = getClubWeeklyPayroll(c, id).total + (c.ownershipCareer?.business?.clubs[id] ? 0 : b.executives.reduce((n, e) => n + e.wage, 0));
  const income = f.income;
  const expenses = f.expenditure + (c.ownershipCareer?.business?.clubs[id] ? 0 : b.executives.reduce((n,e) => n + e.wage * 52, 0));
  const margin = income ? (income - expenses) / income * 100 : 0;
  const wageRatio = income ? payroll * 52 / income * 100 : 0;
  const reserve = getOwnerReserve(c, id, b.plan.reserveMonths) + (c.ownershipCareer?.business?.clubs[id] ? 0 : b.executives.reduce((n,e) => n + e.wage * 52 / 12 * b.plan.reserveMonths, 0));
  return { income, expenses, margin, wageRatio, payroll, reserve, cash: club.balance, debt: club.debt, valuation: getClubMarketValue(c,id), risk: clamp(Math.round(35 + Math.max(0, reserve - club.balance) / Math.max(1,reserve) * 35 + Math.max(0, wageRatio - 60) * .6 + (margin < 0 ? 15 : 0)),0,100) };
}
export function saveBusinessPlan(c: Career, id: string, p: BusinessPlan): Career {
  if (![p.horizon,p.targetMargin,p.targetWageRatio,p.targetPosition,p.academyTarget,p.transferLimit,p.reserveMonths].every(Number.isFinite)) return c;
  return mutate(c,id,(b,club,next) => {
    b.plan = { horizon: clamp(Math.round(p.horizon),3,5), targetMargin: clamp(p.targetMargin,-10,30), targetWageRatio: clamp(p.targetWageRatio,30,90), targetPosition: clamp(Math.round(p.targetPosition),1,30), academyTarget: clamp(Math.round(p.academyTarget),1,20), transferLimit: Math.max(0,Math.round(p.transferLimit)), reserveMonths: clamp(Math.round(p.reserveMonths),1,12), startSeason: next.season };
    club.targetPosition = b.plan.targetPosition;
    next.ownershipCareer!.mandates[id] = b.plan.targetPosition;
    log(next,id,"Business plan approved", "Strategic targets and delegated transfer limit updated."); return true;
  });
}
export function hireBusinessExecutive(c: Career, id: string, role: ExecutiveRole, candidateId: string, years: number): Career {
  if (!EXECUTIVE_ROLES.includes(role) || !Number.isFinite(years) || years < 1 || years > 5) return c;
  const candidate = clubExecutiveCandidates(c,id,role).find(e => e.id === candidateId);
  const score = executiveInterviewScore(c,id,role,candidateId);
  if (!candidate || score === null || score < 50) return c;
  return mutate(c,id,(b,club,next) => {
    const old = b.executives.find(e => e.role === role);
    if (old?.id === candidateId) return false;
    const cost = (old?.wage ?? 0) * 12 + candidate.wage * 4;
    if (club.balance - cost < businessMetrics(next,id)!.reserve) return false;
    club.balance -= cost;
    b.executives = [...b.executives.filter(e => e.role !== role), { ...candidate, performance: score, endSeason: next.season + Math.round(years) }];
    log(next,id,"Executive appointed · " + role, candidate.name + " signed. Settlement and signing costs " + money(cost),-cost); return true;
  });
}
export function dismissBusinessExecutive(c: Career,id: string,role: ExecutiveRole): Career {
  return mutate(c,id,(b,club,next) => {
    const e = b.executives.find(x => x.role === role);
    if (!e || club.balance < e.wage * 12) return false;
    club.balance -= e.wage * 12; b.executives = b.executives.filter(x => x.role !== role);
    log(next,id,"Executive dismissed · " + role, e.name + " received 12 weeks' settlement.",-e.wage*12); return true;
  });
}
export function getBusinessProposals(c: Career,id: string): BusinessProposal[] {
  const b = getOwnerBusiness(c,id); const club = c.clubs.find(x => x.id === id);
  if (!b || !club) return [];
  const scale = Math.max(100000, Math.round(club.reputation ** 2 * 180 / 1000)*1000);
  const ideas: [string,string,ExecutiveRole,number,number,number][] = [
    ["International retail licensing","Commercial","Commercial Director",3,1.6,35],
    ["Regional academy network","Academy","Sporting Director",4,1.1,30],
    ["Training complex expansion","Training","Operations Director",7,1.25,40],
    ["Affordable matchday programme","Community","Chief Executive",2,.75,20],
    ["Stadium hospitality refurbishment","Commercial","Commercial Director",5,1.5,35],
    ["Club superstore expansion","Retail","Commercial Director",4,1.3,30],
    ["Hotel and conference complex","Property","Operations Director",12,1.2,45],
    ["Community coaching fund","Community","Sporting Director",2,.7,20]
  ];
  return ideas.map(([title,area,sponsor,cost,ret,risk],i) => ({ id: id+"-s"+c.season+"-p"+i, clubId:id,title,area,sponsor,cost:scale*cost,annualReturn:Math.round(scale*cost*ret/3),risk,duration:2+i%2,status:"Pending",createdSeason:c.season }));
}
export function decideBusinessProposal(c: Career,id: string,proposalId: string,approve: boolean): Career {
  const b = getOwnerBusiness(c,id);
  const p = b?.proposals.find(x => x.id === proposalId) ?? getBusinessProposals(c,id).find(x => x.id === proposalId);
  if (!p || p.status !== "Pending") return c;
  return mutate(c,id,(biz,club,next) => {
    if (approve && club.balance - p.cost < businessMetrics(next,id)!.reserve) return false;
    const votes = getBusinessExecutiveVotes(next,id,p.id);
    const item: BusinessProposal = { ...p, votes, status: approve ? "Approved" : "Rejected", completionSeason: approve ? next.season + p.duration : undefined };
    biz.proposals = [...biz.proposals.filter(x => x.id !== p.id),item];
    if (approve) club.balance -= p.cost;
    log(next,id,(approve ? "Approved · " : "Rejected · ") + p.title, approve ? "Capital committed. Project returns begin after completion." : "Proposal declined.", approve ? -p.cost : 0); return true;
  });
}
export function setBusinessInsurance(c: Career,id: string,coverage: number): Career {
  if (!Number.isFinite(coverage) || coverage < 0 || coverage > 100) return c;
  return mutate(c,id,(b,club,next) => {
    const premium = Math.round(club.stadium.capacity * 25 * coverage / 100);
    b.insurance = premium; b.insuredValue = coverage;
    log(next,id,"Insurance cover updated", coverage + "% property loss cover; annual premium " + money(premium)); return true;
  });
}
export function resolveBusinessRisk(c: Career,id: string,riskId: string,mitigate: boolean): Career {
  return mutate(c,id,(b,club,next) => {
    const r = b.risks.find(x => x.id === riskId && x.status === "Open");
    if (!r) return false;
    if (r.title === "Regulatory review") return false;
    const cost = mitigate ? Math.round(r.cost * .25) : r.insured ? Math.round(r.cost * (1-b.insuredValue/100)) : r.cost;
    if (club.balance < cost) return false;
    club.balance -= cost; r.status = "Resolved";
    b.reputation.lenders = clamp(b.reputation.lenders + (mitigate ? 3 : -3),0,100);
    log(next,id,mitigate ? "Risk mitigation funded" : "Risk settled",r.title + " · " + money(cost),-cost); return true;
  });
}
export function markBusinessInboxRead(c: Career, messageId: string): Career {
  if (!c.ownershipCareer?.business?.inbox.some(m => m.id === messageId && !m.read)) return c;
  const next = structuredClone(c); next.ownershipCareer!.business!.inbox.find(m => m.id === messageId)!.read = true; return next;
}
export function reviewOwnerBusiness(c: Career,season: number) {
  const owner = c.ownershipCareer;
  if (!owner) return;
  for (const id of owner.ownedClubIds) {
    const b = getOwnerBusiness(c,id)!;
    owner.business ??= { clubs: {}, inbox: [] };
    owner.business.clubs[id] ??= b;
    if (b.lastReview === season) continue;
    const club = c.clubs.find(x => x.id === id)!;
    const m = businessMetrics(c,id)!;
    b.lastReview = season;
    for (const p of b.proposals) if (p.status === "Approved" && (p.completionSeason ?? Infinity) <= season + 1) {
      p.status = "Completed";
      if (["Commercial","Retail","Property"].includes(p.area)) b.commercialIncome += p.annualReturn;
      if (p.area === "Retail") { club.stadium.superstoreLevel = Math.min(20,(club.stadium.superstoreLevel ?? 0)+1); club.stadium.superstore = true; }
      else if (p.area === "Academy") { club.academyLevel = Math.min(20,club.academyLevel + 1); club.stadium.academyCampusLevel = Math.min(20,(club.stadium.academyCampusLevel ?? 0)+1); }
      else if (p.area === "Training") club.trainingLevel = Math.min(20,club.trainingLevel+1);
      else if (p.area === "Property") { club.stadium.hotelLevel = Math.min(20,(club.stadium.hotelLevel ?? 0)+1); club.stadium.hotel = true; }
      else if (p.area === "Community") { club.supporterConfidence = Math.min(100,club.supporterConfidence + 3); club.stadium.fanZoneLevel = Math.min(20,(club.stadium.fanZoneLevel ?? 0)+1); }
    }
    if (b.namingRights && b.namingRights.expires <= season) { club.stadium.name = b.namingRights.original; delete b.namingRights; }
    const namingIncome = b.namingRights?.annual ?? 0;
    const costs = b.annualCommitted + b.insurance;
    club.balance += b.commercialIncome + namingIncome - costs;
    if (b.commercialIncome || namingIncome || costs) log(c,id,"Annual business settlement", "Commercial and naming income " + money(b.commercialIncome + namingIncome) + " · commitments and insurance " + money(costs), b.commercialIncome + namingIncome - costs);
    for (const e of b.executives) {
      const success = e.role === "Finance Director" ? m.margin >= b.plan.targetMargin : e.role === "Sporting Director" ? club.academyLevel >= b.plan.academyTarget : e.role === "Commercial Director" ? b.commercialIncome > 0 : e.role === "Chief Executive" ? m.margin >= b.plan.targetMargin && club.supporterConfidence >= 55 : club.balance >= m.reserve;
      const traits = stakeholderTraits(`${id}:${e.id}:${e.name}`);
      const review = success ? 5 + traits.ambition / 20 : -3 - (100 - traits.patience) / 20;
      e.performance = clamp(Math.round(e.performance + review),0,100);
      e.bonus = e.performance >= 75 && club.balance > m.reserve + e.wage * 2 ? e.wage * 2 : 0;
      if (e.bonus) club.balance -= e.bonus;
      e.reviewedSeason = season;
    }
    for (const risk of b.risks) if (risk.status === "Open" && risk.season < season && risk.title !== "Regulatory review") {
      const cost = risk.insured ? Math.round(risk.cost * (1-b.insuredValue/100)) : risk.cost;
      club.balance -= cost; risk.status = "Resolved";
      log(c,id,"Unresolved risk settled",risk.title+" cost "+money(cost),-cost);
    }
    const incident = seed(id + season + "risk") % 100;
    if (m.risk >= 55 || incident < 12) {
      const risk: BusinessRisk = { id: id+"-risk-"+season, clubId:id, title: m.cash < m.reserve ? "Liquidity shortfall" : "Infrastructure disruption", detail: "Finance has flagged an unexpected operating exposure. Resolve it to protect operations.", cost: Math.max(50000,Math.round(club.stadium.capacity * (m.cash < m.reserve ? 35 : 18))), probability: m.risk, insured: m.cash >= m.reserve, status:"Open",season };
      b.risks.push(risk);
      owner.business.inbox.unshift({ id:risk.id,clubId:id,title:risk.title,detail:risk.detail,read:false });
    }
    b.reputation.lenders = clamp(b.reputation.lenders + (m.margin >= 0 ? 3 : -6),0,100);
    b.reputation.regulators = clamp(b.reputation.regulators + (m.wageRatio <= b.plan.targetWageRatio ? 2 : -4),0,100);
    b.reputation.supporters = club.supporterConfidence;
    b.reputation.sponsors = clamp(b.reputation.sponsors + (b.commercialIncome > 0 ? 3 : 0),0,100);
    if ((m.wageRatio > b.plan.targetWageRatio + 15 || m.margin < -15) && !b.risks.some(r => r.status === "Open" && r.title === "Regulatory review")) {
      const risk: BusinessRisk = { id:id+"-regulatory-"+season,clubId:id,title:"Regulatory review",detail:"The regulator has requested an independent review of financial sustainability.",cost:Math.max(50000,Math.round(m.expenses*.002)),probability:100,insured:false,status:"Open",season };
      b.risks.push(risk);
      owner.business.inbox.unshift({ id:risk.id,clubId:id,title:risk.title,detail:risk.detail,read:false });
    }
    b.reputation.peers = owner.reputation;
    for (const investor of b.investors) if (investor.id !== "owner" && investor.shares > 0) {
      const traits = stakeholderTraits(`${id}:investor:${investor.id}`);
      const margin = m.margin >= b.plan.targetMargin ? 2 + traits.ambition / 20 : -1 - (100 - traits.patience) / 20;
      const wages = m.wageRatio > b.plan.targetWageRatio ? -1 - (100 - traits.risk) / 35 : 1;
      investor.satisfaction = clamp(Math.round(investor.satisfaction + margin + wages),0,100);
    }
    for (const executive of b.executives) if (executive.endSeason <= season) { executive.performance = Math.max(0, executive.performance - 8); }
    b.reports.push({ season,valuation:m.valuation,margin:m.margin,wageRatio:m.wageRatio,executiveCost:b.executives.reduce((n,e) => n + e.wage * 52, 0),commercial:b.commercialIncome,risk:m.risk });
    b.transferSpend = 0; b.spendSeason = season + 1;
    owner.business.inbox.unshift({ id:id+"-review-"+season,clubId:id,title:"Annual executive review",detail:"Margin " + m.margin.toFixed(1) + "% · wage ratio " + m.wageRatio.toFixed(1) + "% · risk " + m.risk + "/100.",read:false });
  }
}
export function requestBusinessBids(c: Career,id: string): Career {
  return mutate(c,id,(b,club,next) => {
    if (b.bids.some(x => x.season === next.season)) return false;
    const value = getClubMarketValue(next,id);
    ["Meridian Sports Capital","Harbour Football Partners","Summit Leisure Group"].forEach((buyer,i) => b.bids.push({ id:id+"-buyer-"+next.season+"-"+i,clubId:id,buyer,offer:Math.round(value*(.88+i*.065)/100000)*100000,season:next.season,status:"Open" }));
    log(next,id,"Club sale market opened","Three indicative offers received subject to debt settlement and sale approval."); return true;
  });
}
export function rejectBusinessBid(c: Career,id: string,bidId: string): Career {
  return mutate(c,id,(b) => { const bid = b.bids.find(x => x.id === bidId && x.status === "Open"); if (!bid) return false; bid.status = "Rejected"; return true; });
}
export function acceptBusinessBid(c: Career,id: string,bidId: string): Career {
  const b = getOwnerBusiness(c,id); const bid = b?.bids.find(x => x.id === bidId && x.status === "Open");
  if (!bid) return c;
  const value = getClubMarketValue(c,id);
  const next = sellOwnershipClub(c,id);
  if (next === c || next.ownershipCareer?.ownedClubIds.includes(id)) return c;
  const proceeds = Math.floor(value*getBusinessOwnedPercent(c,id)/100*.9/100000)*100000;
  const adjustment = bid.offer * getBusinessOwnedPercent(c,id) / 100 * .97 - proceeds;
  if (next.ownershipCareer!.capital + adjustment < 0) return c;
  next.ownershipCareer!.capital += Math.round(adjustment);
  log(next,id,"Sale completed · " + bid.buyer,"Buyer offer " + money(bid.offer) + " less 3% transaction costs.", Math.round(adjustment));
  return next;
}


export function issueBusinessShares(c: Career,id: string,investorId: string,percent: number): Career {
  if (!Number.isFinite(percent) || percent < 1 || percent > 24) return c;
  return mutate(c,id,(b,club,next) => {
    const owner = b.investors.find(i => i.id === "owner")!;
    const investor = b.investors.find(i => i.id === investorId && i.id !== "owner");
    const totalOutside = 100 - owner.shares;
    if (!investor || totalOutside + percent > 49) return false;
    const proceeds = Math.round(getClubMarketValue(next,id) * percent / (100-percent));
    owner.shares -= percent; owner.influence = owner.shares;
    investor.shares += percent; investor.influence = investor.shares;
    club.balance += proceeds;
    log(next,id,"Share issue completed",investor.name + " invested " + money(proceeds) + " for " + percent + "% of the club.",proceeds);
    return true;
  });
}

export function buyBusinessShares(c: Career,id: string,investorId: string,percent: number): Career {
  if (!Number.isFinite(percent) || percent < 1) return c;
  return mutate(c,id,(b,club,next) => {
    const investor = b.investors.find(i => i.id === investorId && i.id !== "owner");
    const owner = b.investors.find(i => i.id === "owner")!;
    if (!investor || percent > investor.shares) return false;
    const cost = Math.round(getClubMarketValue(next,id)*percent/100*1.05);
    if (next.ownershipCareer!.capital < cost) return false;
    next.ownershipCareer!.capital -= cost; investor.shares -= percent; investor.influence = investor.shares;
    owner.shares += percent; owner.influence = owner.shares;
    log(next,id,"Shares repurchased",investor.name + " sold " + percent + "% for " + money(cost) + ".", -cost); return true;
  });
}

export function getBusinessOwnedPercent(c: Career,id: string) {
  return c.ownershipCareer?.business?.clubs[id]?.investors.find(i => i.id === "owner")?.shares ?? 100;
}

export function reviewBusinessQuarter(c: Career, date: string) {
  const owner = c.ownershipCareer;
  if (!owner) return;
  const quarter = date.slice(0,4)+"-Q"+Math.ceil(Number(date.slice(5,7))/3);
  if (owner.business && owner.ownedClubIds.every(id => owner.business?.clubs[id]?.lastQuarter === quarter)) return;
  owner.business ??= { clubs: {}, inbox: [] };
  for (const id of owner.ownedClubIds) {
    const b = owner.business.clubs[id] ??= structuredClone(getOwnerBusiness(c,id)!);
    if (b.lastQuarter === quarter) continue;
    b.lastQuarter = quarter;
    const m = businessMetrics(c,id)!;
    const key = id+"-quarter-"+quarter;
    owner.business.inbox.unshift({ id:key,clubId:id,title:"Quarterly board briefing",detail:"Cash "+money(m.cash)+" · wage ratio "+m.wageRatio.toFixed(1)+"% · risk "+m.risk+"/100. "+(m.cash < m.reserve ? "Cash is below the reserve target." : "Reserve target covered."),read:false });
    if (m.cash < m.reserve && !b.risks.some(r => r.status === "Open" && r.title === "Liquidity shortfall")) {
      b.risks.push({ id:key+"-liquidity",clubId:id,title:"Liquidity shortfall",detail:"Cash is below the planned payroll reserve. Inject capital or reduce spending.",cost:Math.max(50000,Math.round((m.reserve-m.cash)*.05)),probability:m.risk,insured:false,status:"Open",season:c.season });
    }
  }
}

export function renewBusinessExecutive(c: Career,id: string,role: ExecutiveRole,years: number): Career {
  if (!Number.isInteger(years) || years < 1 || years > 5) return c;
  return mutate(c,id,(b,club,next) => {
    const e = b.executives.find(x => x.role === role);
    if (!e) return false;
    const cost = e.wage * 2;
    if (club.balance - cost < businessMetrics(next,id)!.reserve) return false;
    club.balance -= cost; e.endSeason = Math.max(next.season,e.endSeason)+years;
    log(next,id,"Executive contract renewed",e.name+" renewed for "+years+" seasons.",-cost); return true;
  });
}

export function stressBusiness(c: Career,id: string,scenario: "Relegation" | "Sponsor loss" | "Attendance decline") {
  const m = businessMetrics(c,id);
  if (!m) return null;
  const f = getClubFinancialForecast(c,id,1)[0].incomeBreakdown;
  const drivers = scenario === "Relegation"
    ? [{ label:"Broadcast", amount:f.broadcast, reduction:.35 }, { label:"Sponsors", amount:f.sponsors, reduction:.15 }, { label:"Matchday", amount:f.tickets+f.programmes+f.catering, reduction:.15 }]
    : scenario === "Sponsor loss"
      ? [{ label:"Sponsors", amount:f.sponsors, reduction:.5 }]
      : [{ label:"Matchday", amount:f.tickets+f.programmes+f.catering, reduction:.2 }, { label:"Merchandise", amount:f.merchandise, reduction:.1 }];
  const losses = drivers.map(d => ({ label:d.label, amount:Math.round(d.amount*d.reduction), percent:Math.round(d.reduction*100) }));
  const reduction = losses.reduce((sum,d) => sum+d.amount,0);
  const stressedIncome = m.income-reduction;
  const closingCash = Math.round(m.cash+stressedIncome-m.expenses);
  return { lostIncome:reduction, margin:(stressedIncome-m.expenses)/Math.max(1,stressedIncome)*100, closingCash, losses, reserveShortfall:Math.max(0,Math.round(m.reserve-closingCash)) };
}

export function refinanceBusinessLoan(c: Career,loanId: string): Career {
  const owner = c.ownershipCareer;
  const loan = owner?.loans?.find(l => l.id === loanId && l.outstandingBalance > 0);
  if (!owner || !loan || loan.status === "arrears" || owner.reputation < 60 || loan.termSeasonsRemaining >= 7) return c;
  const fee = Math.ceil(loan.outstandingBalance*.02);
  if (owner.capital < fee) return c;
  const next = structuredClone(c);
  const group = next.ownershipCareer!;
  const target = group.loans!.find(l => l.id === loanId)!;
  group.capital -= fee; target.termSeasonsRemaining = 7;
  target.annualPrincipalPayment = Math.ceil(target.outstandingBalance / 7);
  target.annualInterestRate = Math.max(.06,target.annualInterestRate-.005);
  log(next,loan.clubId,"Acquisition loan refinanced","Seven-season term, 0.5 point rate reduction, fee "+money(fee)+".",-fee);
  return next;
}
export type BusinessCredit = { limit: number; drawn: number; rate: number; maturity: number; lastServiced?: number };
export function getBusinessCredit(c: Career,id: string): BusinessCredit | null {
  const b = getOwnerBusiness(c,id);
  const club = c.clubs.find(x => x.id === id);
  if (!b || !club) return null;
  return b.credit ?? { limit: Math.round(getClubMarketValue(c,id)*.08/100000)*100000, drawn:0, rate:.065 + (100-b.reputation.lenders)/1000, maturity:c.season+5 };
}
export function drawBusinessCredit(c: Career,id: string,amount: number): Career {
  const quote = getBusinessCredit(c,id);
  if (!quote || !Number.isFinite(amount) || amount <= 0 || amount > quote.limit-quote.drawn) return c;
  return mutate(c,id,(b,club,next) => {
    b.credit ??= quote;
    const draw = Math.floor(amount);
    b.credit.drawn += draw; club.balance += draw; club.debt += draw;
    log(next,id,"Credit facility drawn",money(draw)+" borrowed at "+(b.credit.rate*100).toFixed(1)+"% annual interest.",draw); return true;
  });
}
export function repayBusinessCredit(c: Career,id: string,amount: number): Career {
  const credit = getBusinessCredit(c,id);
  if (!credit || !Number.isFinite(amount) || amount <= 0 || amount > credit.drawn) return c;
  return mutate(c,id,(b,club,next) => {
    const payment = Math.floor(amount);
    if (club.balance < payment || !b.credit) return false;
    b.credit.drawn -= payment; club.debt = Math.max(0,club.debt-payment); club.balance -= payment;
    log(next,id,"Credit repaid",money(payment)+" principal repaid from club cash.",-payment); return true;
  });
}

export function getExecutiveInterview(c: Career,id: string,role: ExecutiveRole,candidateId: string) {
  if (!owned(c,id)) return null;
  const candidate = clubExecutiveCandidates(c,id,role).find(x => x.id === candidateId);
  if (!candidate) return null;
  return [
    { topic:"Financial discipline", score:clamp(candidate.competence + (role === "Finance Director" ? 5 : -2),0,100) },
    { topic:"Leadership and influence", score:candidate.influence },
    { topic:"Club strategy", score:clamp((candidate.competence+candidate.influence)/2,0,100) }
  ];
}

export function reviewBusinessCredit(c: Career,season: number) {
  const owner = c.ownershipCareer;
  if (!owner?.business) return;
  for (const id of owner.ownedClubIds) {
    const b = owner.business.clubs[id], credit = b?.credit;
    const club = c.clubs.find(x => x.id === id);
    if (!credit || !club || credit.drawn <= 0 || credit.lastServiced === season) continue;
    const interest = Math.ceil(credit.drawn*credit.rate);
    const principal = credit.maturity <= season ? credit.drawn : 0;
    club.balance -= interest + principal; club.debt = Math.max(0,club.debt-principal);
    credit.drawn -= principal; credit.lastServiced = season;
    if (club.balance < 0) b.reputation.lenders = Math.max(0,b.reputation.lenders-8);
    log(c,id,"Credit service",money(interest)+" interest and "+money(principal)+" principal paid.",-interest-principal);
  }
}
export function negotiateBusinessBid(c: Career,id: string,bidId: string,asking: number): Career {
  if (!Number.isFinite(asking) || asking <= 0) return c;
  return mutate(c,id,(b,club,next) => {
    const bid = b.bids.find(x => x.id === bidId && x.status === "Open");
    if (!bid) return false;
    const original = bid.offer;
    const accepted = asking <= original * 1.08 && asking >= original * .95;
    if (accepted) bid.offer = Math.round(asking);
    else if (asking > original) bid.offer = Math.round(original * 1.025);
    log(next,id,"Buyer negotiation · "+bid.buyer,accepted ? "Buyer accepted revised terms." : "Buyer returned a revised indicative offer.");
    return true;
  });
}

export function getBusinessValuationHistory(c: Career,id: string) {
  const b = getOwnerBusiness(c,id);
  if (!b) return [];
  return [...b.reports.map(r => ({ season:r.season, valuation:r.valuation })), { season:c.season, valuation:getClubMarketValue(c,id) }];
}
export type ExecutiveInterview = { role: ExecutiveRole; candidateId: string; answers: number[]; season: number };
export const EXECUTIVE_QUESTIONS = [
  { question:"How would you handle a cash shortfall?", answers:["Protect payroll and review discretionary spending","Borrow immediately without reviewing terms","Delay reporting the shortfall"] },
  { question:"How would you manage disagreement with the head coach?", answers:["Agree clear responsibilities and review evidence","Override all football decisions","Avoid discussing the disagreement"] },
  { question:"How would you approach a long-term investment?", answers:["Test returns, risks and funding before approval","Approve on reputation alone","Reject every investment"] }
] as const;

export function answerExecutiveInterview(c: Career,id: string,role: ExecutiveRole,candidateId: string,answer: number): Career {
  if (!EXECUTIVE_ROLES.includes(role) || !executiveCandidates(id,role).some(x => x.id === candidateId) || !Number.isInteger(answer) || answer < 0 || answer > 2) return c;
  return mutate(c,id,(b,club,next) => {
    let interview = b.interview;
    if (!interview || interview.role !== role || interview.candidateId !== candidateId || interview.season !== next.season) interview = { role, candidateId, answers:[], season:next.season };
    if (interview.answers.length >= EXECUTIVE_QUESTIONS.length) return false;
    interview.answers.push(answer); b.interview = interview;
    return true;
  });
}

export function executiveInterviewScore(c: Career,id: string,role: ExecutiveRole,candidateId: string): number | null {
  const interview = getOwnerBusiness(c,id)?.interview;
  if (!interview || interview.role !== role || interview.candidateId !== candidateId || interview.season !== c.season || interview.answers.length !== EXECUTIVE_QUESTIONS.length) return null;
  const candidate = clubExecutiveCandidates(c,id,role).find(x => x.id === candidateId);
  return candidate ? clamp(Math.round(candidate.competence * .6 + interview.answers.reduce((n,a) => n + (a === 0 ? 13 : a === 1 ? 5 : 0),0)),0,100) : null;
}
export function getBusinessShareholderVote(c: Career,id: string,proposalId: string) {
  const b = getOwnerBusiness(c,id);
  const p = b?.proposals.find(x => x.id === proposalId) ?? getBusinessProposals(c,id).find(x => x.id === proposalId);
  if (!b || !p) return [];
  return b.investors.filter(i => i.id !== "owner" && i.shares > 0).map(i => {
    const support = i.satisfaction + (p.area === "Community" && i.id === "trust" ? 20 : 0) >= 55 + p.risk / 3;
    return { name:i.name, votes:i.shares, support, reason:support ? "Supports the proposal" : "Requests stronger safeguards" };
  });
}

export function resolveBusinessInvestigation(c: Career,id: string,riskId: string): Career {
  return mutate(c,id,(b,club,next) => {
    const risk = b.risks.find(r => r.id === riskId && r.status === "Open" && r.title === "Regulatory review");
    if (!risk) return false;
    const cost = Math.round(risk.cost * .3);
    if (club.balance < cost) return false;
    club.balance -= cost; risk.status = "Resolved";
    b.reputation.regulators = Math.min(100,b.reputation.regulators+6);
    log(next,id,"Regulatory review resolved","Independent audit completed for "+money(cost)+".",-cost);
    return true;
  });
}
export function getNamingRightsOffers(c: Career,id: string) {
  const b = getOwnerBusiness(c,id), club = c.clubs.find(x => x.id === id);
  if (!b || !club || (b.namingRights && b.namingRights.expires > c.season)) return [];
  const scale = Math.max(100000,Math.round(getClubMarketValue(c,id)*.012/1000)*1000);
  return ["Meridian Energy","Harbour Finance","Summit Mobility"].map((name,i) => ({ name, annual:Math.round(scale*(.9+i*.12)), years:3+i }));
}
export function acceptNamingRights(c: Career,id: string,name: string): Career {
  const offer = getNamingRightsOffers(c,id).find(o => o.name === name);
  if (!offer) return c;
  return mutate(c,id,(b,club,next) => {
    b.namingRights = { name, annual:offer.annual, expires:next.season+offer.years, original:club.stadium.name };
    club.stadium.name = name+" Stadium";
    log(next,id,"Naming rights signed",name+" · "+money(offer.annual)+"/year for "+offer.years+" seasons."); return true;
  });
}

export function getBusinessExecutiveVotes(c: Career,id: string,proposalId: string): NonNullable<BusinessProposal["votes"]> {
  const b = getOwnerBusiness(c,id);
  const p = b?.proposals.find(x => x.id === proposalId) ?? getBusinessProposals(c,id).find(x => x.id === proposalId);
  if (!b || !p) return [];
  return p.votes ?? b.executives.map(e => {
    const support = e.role === p.sponsor || e.competence + e.influence / 4 > 60 + p.risk / 2;
    return { role:e.role, support, reason:e.role === p.sponsor ? "Project sponsor" : support ? "Expected return supports investment" : "Concern about delivery risk" };
  });
}

export type OwnershipBriefItem = { title: string; detail: string; level: "Urgent" | "Review" | "On track"; section: "Banking & Risk" | "Board Decisions" | "Executive Team" | "Strategy Centre" };
export function getOwnershipBrief(c: Career, id: string): OwnershipBriefItem[] {
  const b = getOwnerBusiness(c,id), m = businessMetrics(c,id);
  if (!b || !m) return [];
  const items: OwnershipBriefItem[] = [];
  if (m.cash < m.reserve) items.push({ title:"Cash reserve below target", detail:money(m.reserve-m.cash)+" needed to reach the planned reserve. Review liquidity and financing options.",level:"Urgent",section:"Banking & Risk" });
  if (m.wageRatio > b.plan.targetWageRatio) items.push({ title:"Payroll above plan",detail:"Wages are "+m.wageRatio.toFixed(1)+"% of revenue against a "+b.plan.targetWageRatio+"% ceiling. Review the financial outlook with the board.",level:"Review",section:"Strategy Centre" });
  for (const risk of b.risks.filter(r => r.status === "Open")) items.push({title:risk.title,detail:risk.detail,level:risk.title === "Regulatory review" ? "Urgent" : "Review",section:"Banking & Risk"});
  for (const e of b.executives.filter(e => e.endSeason <= c.season + 1)) items.push({title:e.role+" contract review",detail:e.name+" · contract ends in season "+e.endSeason+". Review succession or renewal.",level:"Review",section:"Executive Team"});
  const projects = b.proposals.filter(p => p.status === "Approved");
  for (const p of projects) items.push({title:p.title,detail:"Capital committed · completion planned for season "+p.completionSeason+".",level:"On track",section:"Board Decisions"});
  if (!items.length) items.push({title:"No immediate board actions",detail:"Cash and payroll are within the current plan. Continue monitoring quarterly reports.",level:"On track",section:"Strategy Centre"});
  return items.sort((a,b) => ["Urgent","Review","On track"].indexOf(a.level)-["Urgent","Review","On track"].indexOf(b.level));
}
