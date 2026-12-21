import { getCalendarDate, getClub, getClubFinancialForecast, getManagerInbox, getRequiredManagerInboxActions, type Career, type ManagerInboxRoute } from "./game";
import { getAnalystSummary, getShapeAnalysis, getPressingAnalysis } from "./match-analysis";
import { getAnalyticsFixtures } from "./analytics-centre";

export type DecisionRoute = ManagerInboxRoute | "medical";
export type DecisionQueueItem = { id: string; title: string; detail: string; consequence: string; priority: "Urgent" | "Action needed" | "Update"; owner: string; route: DecisionRoute; required: boolean; deadline?: string };

/** Build a working queue from live inbox decisions and current club risks. */
export function getDecisionQueue(c: Career): DecisionQueueItem[] {
  if (c.unemployed || c.ownershipCareer) return [];
  const required = new Set(getRequiredManagerInboxActions(c).map(m => m.id));
  const bidDeadlines = new Map((c.incomingTransferOffers ?? []).filter(b => b.status === "Pending").map(b => ["transfer-bid:"+b.id,b.expiresDate]));
  const messages = getManagerInbox(c).filter(m => required.has(m.id) || m.priority !== "Update" && !m.read);
  const items: DecisionQueueItem[] = messages.map(m => ({
    id:m.id, title:m.subject, detail:m.body, priority:m.priority, route:m.route, required:required.has(m.id), deadline:bidDeadlines.get(m.id),
    owner:({ Contracts:"Football leadership", "Transfer offer":"Recruitment", "Press conference":"Media team", "Player welfare":"Player care", Commercial:"Commercial team", Scouting:"Scouting team" } as Partial<Record<typeof m.category,string>>)[m.category] ?? "Club staff",
    consequence:required.has(m.id) ? "A response is required before advancing." : "Review the update to assess its impact."
  }));
  const club = getClub(c);
  const forecast = getClubFinancialForecast(c,club.id,1)[0];
  if (forecast.closingBalance < 0) items.push({id:"cash-outlook",title:"Cash-flow warning",detail:"The current forecast ends below zero. Review committed costs and available funding.",consequence:"A projected shortfall may require financing or spending changes.",priority:"Action needed",owner:"Finance director",route:"finance",required:false});
  const tired = c.players.filter(p => p.clubId === club.id && !p.retired && (!p.squadLevel || p.squadLevel === "First team") && (p.condition ?? 100) < 70);
  if (tired.length) items.push({id:"recovery-watch",title:"Recovery review",detail:tired.length+" first-team players are below 70 condition.",consequence:"Review workload and availability before selection.",priority:"Action needed",owner:"Medical team",route:"medical",required:false});
  return items.sort((a,b) => Number(b.required)-Number(a.required) || ["Urgent","Action needed","Update"].indexOf(a.priority)-["Urgent","Action needed","Update"].indexOf(b.priority) || (a.deadline ?? "9999").localeCompare(b.deadline ?? "9999"));
}

/** Compare the current plan with observations, without attributing results to one instruction. */
export function getTacticalEvidence(c: Career) {
  const club = getClub(c);
  const fixtures = getAnalyticsFixtures(c,club.id).filter(f => f.played && f.events?.length).slice(0,5);
  return fixtures.map(f => {
    const home = f.homeClubId === club.id;
    const events = f.events ?? [];
    const summary = getAnalystSummary(events,club.id,home);
    const pressure = getPressingAnalysis(events,club.id,home);
    const shape = getShapeAnalysis(events,club.id);
    const snapshot = home ? f.homeTacticalSnapshot : f.awayTacticalSnapshot;
    const inShape = shape.find(s => s.phase === "In possession");
    const outShape = shape.find(s => s.phase === "Out of possession");
    return { id:f.id, date:f.date, opponent:getClub(c,home ? f.awayClubId : f.homeClubId).name,
      formation:snapshot?.formation ?? null, style:snapshot?.style ?? null,
      instructions:snapshot?.tacticalPhasePlan ?? null,
      settings:snapshot ? { press:snapshot.pressingIntensity ?? null, line:snapshot.defensiveLine ?? null,
        tempo:snapshot.passingTempo ?? null, width:snapshot.attackingWidth ?? null } : null,
      inWidth:inShape?.width ?? null, outWidth:outShape?.width ?? null,
      shapeSamples:(inShape?.samples ?? 0)+(outShape?.samples ?? 0),
      passes:summary.classifiedPasses, accuracy:summary.passAccuracy, progressive:summary.progressivePasses,
      xg:summary.expectedGoals, pressureAttempts:pressure.attempts, pressureSuccess:pressure.success,
      line:outShape?.lineHeight ?? null };
  });
}

export function getFinancialVariance(c: Career, clubId = c.clubId) {
  const forecast = getClubFinancialForecast(c,clubId,1)[0];
  const entries = c.finance.filter(e => e.date && e.label).slice(0,12);
  const income = Object.entries(forecast.incomeBreakdown).map(([label,amount]) => ({label,amount}));
  const costs = Object.entries(forecast.expenditureBreakdown).map(([label,amount]) => ({label,amount}));
  const baseline = c.financialBaselines?.[clubId];
  const currentBaseline = baseline?.season === c.season ? baseline : null;
  const changes = (drivers: {label:string; amount:number}[], previous?: Record<string,number>) => previous ? drivers.map(d => ({ ...d, previous:previous[d.label] ?? 0, change:d.amount-(previous[d.label] ?? 0) })).filter(d=>d.change !== 0).sort((a,b)=>Math.abs(b.change)-Math.abs(a.change)) : null;
  return { baseline: currentBaseline, incomeChanges:changes(income,currentBaseline?.incomeBreakdown), expenditureChanges:changes(costs,currentBaseline?.expenditureBreakdown), date:getCalendarDate(c), income:forecast.income, expenditure:forecast.expenditure, net:forecast.net,
    closingBalance:forecast.closingBalance, incomeDrivers:income.sort((a,b) => b.amount-a.amount),
    costDrivers:costs.sort((a,b) => b.amount-a.amount), recentEntries:clubId === c.clubId ? entries : [] };
}

/** Save an explicit forecast baseline for later variance comparisons. */
export function saveFinancialBaseline(c: Career, clubId = c.clubId): Career {
  if (c.unemployed || c.ownershipCareer || clubId !== c.clubId) return c;
  const f = getClubFinancialForecast(c,clubId,1)[0];
  return { ...c, financialBaselines:{ ...c.financialBaselines, [clubId]:{ season:c.season, date:getCalendarDate(c), income:f.income, expenditure:f.expenditure, net:f.net, incomeBreakdown:{...f.incomeBreakdown}, expenditureBreakdown:{...f.expenditureBreakdown} } } };
}
