import { getCalendarDate, getClub, getQuickMatchInputs, getTable, expectedMatchGoalsPer90, simulateGoalsFromMatchPower, type Career, type FootballStyle } from "./game";
import { getRecruitmentDesk, getGroundOutlook, getDevelopmentDesk } from "./career-development";
import { getSquadNeeds, getSeasonPlan, forecastCash, type CashScenario } from "./season-planning";

export const STUDIO_WIDGETS = ["Next Fixture", "Squad Readiness", "Recruitment", "Development", "Finances", "Ground"] as const;
export type StudioWidget = typeof STUDIO_WIDGETS[number];
export const CHALLENGES = ["Standard Career", "Survival", "Promotion", "Youth Pathway", "Financial Recovery"] as const;
export type CareerChallenge = typeof CHALLENGES[number];
export type ManagerStudioState = {
  widgets?: StudioWidget[];
  challenge?: { kind: Exclude<CareerChallenge, "Standard Career">; clubId: string; season: number; startingBalance: number; startingYouthApps: number; result?: { success: boolean; detail: string } };
  developmentPlans?: Record<string, { focus: string; reviewDate: string; startingAbility: number; reviewed?: string }>;
  recruitmentNotes?: { date: string; clubId: string; position: string; note: string }[];
  shared?: { operators: string[]; active: number; handoffs: { date: string; to: string }[] };
};
const youthApps = (c: Career) => c.players.filter(p => p.clubId === c.clubId && p.age <= 21 && !p.retired)
  .reduce((n, p) => n + (p.seasonStats?.appearances ?? 0), 0);
export function setCareerChallenge(c: Career, kind: CareerChallenge): Career {
  if (kind === "Standard Career") return c;
  return { ...c, managerStudio: { ...c.managerStudio, challenge: { kind, clubId: c.clubId, season: c.season,
    startingBalance: getClub(c).balance, startingYouthApps: youthApps(c) } } };
}
export function getChallengeProgress(c: Career) {
  const challenge = c.managerStudio?.challenge;
  if (!challenge || challenge.clubId !== c.clubId) return null;
  if (challenge.result) return { kind: challenge.kind, detail: `${challenge.result.success ? "Completed" : "Not completed"} · ${challenge.result.detail}`, progress: challenge.result.success ? 100 : 0 };
  if (challenge.season !== c.season) return { kind: challenge.kind, detail: "The challenge season has ended.", progress: null };
  const rows = getTable(c);
  const rank = rows.findIndex(r => r.clubId === c.clubId) + 1;
  if (challenge.kind === "Youth Pathway") return { kind: challenge.kind, detail: `${Math.max(0, youthApps(c) - challenge.startingYouthApps)} additional under-22 appearances · target 30`, progress: Math.min(100, Math.max(0, youthApps(c) - challenge.startingYouthApps) / 30 * 100) };
  if (challenge.kind === "Financial Recovery") {
    const change = getClub(c).balance - challenge.startingBalance;
    const target = Math.max(100000, Math.abs(challenge.startingBalance) * .1);
    return { kind: challenge.kind, detail: `£${Math.round(change).toLocaleString("en-GB")} balance change · target £${Math.round(target).toLocaleString("en-GB")}`, progress: Math.max(0, Math.min(100, change / target * 100)) };
  }
  const target = challenge.kind === "Promotion" ? Math.min(3, rows.length) : Math.max(1, rows.length - 3);
  return { kind: challenge.kind, detail: `Position ${rank || "—"} of ${rows.length} · target ${target} or higher`, progress: rank ? Math.min(100, target / rank * 100) : null };
}
export function getStudioBrief(c: Career, scenario: CashScenario = "Expected") {
  const squad = c.players.filter(p => p.clubId === c.clubId && !p.retired && (!p.squadLevel || p.squadLevel === "First team"));
  const plan = getSeasonPlan(c);
  const forecast = forecastCash(c, scenario);
  return { next: plan.fixtures[0] ?? null, busy: plan.fixtures.filter(f => f.workloadAdvice.includes("Short")).length,
    fit: squad.length ? Math.round(squad.reduce((n,p) => n + (p.condition ?? 100), 0) / squad.length) : 0,
    lowMorale: squad.filter(p => p.morale < 50).length, needs: getSquadNeeds(c), recruits: getRecruitmentDesk(c),
    development: getDevelopmentDesk(c), ground: getGroundOutlook(c), forecast };
}
/** Fixed-strength, seeded scoreline sample. Does not advance or modify the career. */
export function runMatchCalibration(c: Career, homeId: string, awayId: string, count = 1000) {
  const samples = Math.max(1, Math.min(5000, Math.floor(count)));
  const input = getQuickMatchInputs(c, homeId, awayId);
  let state = 0x6d2b79f5;
  const random = () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
  let home = 0, away = 0, draws = 0, blanks = 0, homeGoals = 0, awayGoals = 0;
  for (let i = 0; i < samples; i++) {
    const h = simulateGoalsFromMatchPower(input.homePower, input.awayPower, input.homeAdvantage, random, 90, input.homeSetPieceXg);
    const a = simulateGoalsFromMatchPower(input.awayPower, input.homePower, 0, random, 90, input.awaySetPieceXg);
    homeGoals += h; awayGoals += a; home += Number(h > a); away += Number(a > h); draws += Number(h === a); blanks += Number(h + a === 0);
  }
  return { samples, home, away, draws, blanks, homeGoals: homeGoals / samples, awayGoals: awayGoals / samples,
    expectedHome: expectedMatchGoalsPer90(input.homePower, input.awayPower, input.homeAdvantage, input.homeSetPieceXg),
    expectedAway: expectedMatchGoalsPer90(input.awayPower, input.homePower, 0, input.awaySetPieceXg) };
}

/** Compare the same random seed sequence across styles without changing the career. */
export function compareTacticalStyles(c: Career, homeId: string, awayId: string, count = 500) {
  const samples = Math.max(1, Math.min(2000, Math.floor(count)));
  const baseline = getQuickMatchInputs(c,homeId,awayId);
  const managedHome = homeId === c.clubId;
  return (["Possession","High press","Counter attack"] as FootballStyle[]).map(style => {
    const input = getQuickMatchInputs(c,homeId,awayId,{ styles:{
      home:managedHome ? style : baseline.homeStyle, away:managedHome ? baseline.awayStyle : style
    } });
    let wins = 0, draws = 0, losses = 0, goalsFor = 0, goalsAgainst = 0;
    for (let i = 0; i < samples; i++) {
      let state = (0x6d2b79f5 + Math.imul(i, 2654435761)) >>> 0;
      const random = () => { state = (Math.imul(state,1664525)+1013904223) >>> 0; return state / 4294967296; };
      const h = simulateGoalsFromMatchPower(input.homePower,input.awayPower,input.homeAdvantage,random,90,input.homeSetPieceXg);
      const a = simulateGoalsFromMatchPower(input.awayPower,input.homePower,0,random,90,input.awaySetPieceXg);
      const scored = managedHome ? h : a, conceded = managedHome ? a : h;
      goalsFor += scored; goalsAgainst += conceded;
      if (scored > conceded) wins++; else if (scored === conceded) draws++; else losses++;
    }
    return { style, samples, wins, draws, losses, goalsFor:goalsFor/samples, goalsAgainst:goalsAgainst/samples };
  });
}
export function saveStudioWidgets(c: Career, widgets: StudioWidget[]): Career {
  return { ...c, managerStudio: { ...c.managerStudio, widgets: [...new Set(widgets.filter(w => STUDIO_WIDGETS.includes(w)))] } };
}
export function saveDevelopmentPlan(c: Career, playerId: string, focus: string): Career {
  const player = c.players.find(p => p.id === playerId && p.clubId === c.clubId && !p.retired);
  if (!player) return c;
  const review = new Date(getCalendarDate(c) + "T12:00:00Z"); review.setUTCDate(review.getUTCDate() + 28);
  return { ...c, managerStudio: { ...c.managerStudio, developmentPlans: { ...c.managerStudio?.developmentPlans,
    [playerId]: { focus: focus.slice(0, 80), reviewDate: review.toISOString().slice(0, 10), startingAbility: player.overall } } } };
}
export function reviewDevelopmentPlan(c: Career, playerId: string): Career {
  const plan = c.managerStudio?.developmentPlans?.[playerId];
  if (!plan || !c.players.some(p => p.id === playerId && p.clubId === c.clubId)) return c;
  return { ...c, managerStudio: { ...c.managerStudio, developmentPlans: { ...c.managerStudio?.developmentPlans,
    [playerId]: { ...plan, reviewed: getCalendarDate(c) } } } };
}
export function saveRecruitmentNote(c: Career, position: string, note: string): Career {
  if (!["GK","DEF","MID","FWD"].includes(position) || !note.trim() || c.unemployed || c.ownershipCareer) return c;
  const entry = { date: getCalendarDate(c), clubId: c.clubId, position, note: note.trim().slice(0, 300) };
  return { ...c, managerStudio: { ...c.managerStudio, recruitmentNotes: [...(c.managerStudio?.recruitmentNotes ?? []), entry].slice(-200) } };
}
export function setSharedOperators(c: Career, names: string[]): Career {
  const operators = [...new Set(names.map(n => n.trim().slice(0, 28)).filter(Boolean))].slice(0, 4);
  return { ...c, managerStudio: { ...c.managerStudio, shared: operators.length > 1 ? { operators, active: 0, handoffs: [] } : undefined } };
}
export function handoffControl(c: Career): Career {
  const shared = c.managerStudio?.shared;
  if (!shared || shared.operators.length < 2) return c;
  const active = (shared.active + 1) % shared.operators.length;
  return { ...c, managerStudio: { ...c.managerStudio, shared: { ...shared, active,
    handoffs: [...shared.handoffs, { date: getCalendarDate(c), to: shared.operators[active] }].slice(-100) } } };
}
