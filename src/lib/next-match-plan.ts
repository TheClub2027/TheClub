import { buildOppositionScoutingSnapshot, getLineupPositionReport, getManagedFormationSlots, getMatchFormationPoints, getMatchPreparation, getSystemFamiliarity, prepareSystemChange, tacticalPhasePlanForStyle, type Career, type FootballStyle } from "./game";
import { adjustTacticalPhase, adjustTacticalSetting } from "./tactical-adjustment";

/** A preliminary desk read is available for every fixture. A filed report
 * takes precedence when one exists; neither changes the manager's setup. */
export function getNextMatchBrief(career: Career) {
  const prep = getMatchPreparation(career);
  if (!prep) return null;
  const findings = prep.report ?? buildOppositionScoutingSnapshot(career, prep.fixture, prep.opponent.id);
  const style: FootballStyle = findings.opponentStyle === "Possession" ? "High press"
    : findings.opponentStyle === "High press" ? "Counter attack" : "Possession";
  const target = findings.opponentStyle === "Possession"
    ? "Pressure their first pass and keep cover behind the press."
    : findings.opponentStyle === "High press"
    ? "Offer a direct outlet beyond the first pressing line."
    : "Keep a holding player behind the ball when attacking.";
  const shapeRead = findings.opponentFormation === "3-5-2"
    ? "Their central midfield may outnumber yours. Protect the middle and consider using the space outside their wing-backs."
    : ["4-3-3", "4-2-3-1"].includes(findings.opponentFormation)
    ? "Track their wide runners and avoid leaving the full-backs isolated."
    : "Check the space between their lines before committing extra players forward.";
  const suggestedFormation = findings.opponentStyle === "Possession" ? "4-2-3-1"
    : findings.opponentStyle === "High press" ? "4-3-3" : "4-1-4-1";
  const recent = [...career.fixtures, ...(career.domesticCupFixtures ?? []), ...(career.continentalFixtures ?? [])]
    .filter(f => f.played && f.date < prep.fixture.date && (f.homeClubId === prep.opponent.id || f.awayClubId === prep.opponent.id))
    .sort((a,b) => b.date.localeCompare(a.date)).slice(0,5);
  const defenders = new Map((findings.opponentObservedPlayers ?? []).filter(p => p.position === "DEF").map(p => [p.playerId, p]));
  const passes = new Map<string, { total: number; intercepted: number }>();
  for (const fixture of recent) for (const event of fixture.events ?? []) {
    if (event.clubId !== prep.opponent.id || event.type !== "pass" || !event.playerId || !defenders.has(event.playerId) || !event.passOutcome) continue;
    const count = passes.get(event.playerId) ?? { total: 0, intercepted: 0 };
    count.total++;
    if (event.passOutcome === "intercepted") count.intercepted++;
    passes.set(event.playerId, count);
  }
  const pressureTargets = [...passes].filter(([, p]) => p.total >= 5 && p.intercepted >= 2 && p.intercepted / p.total >= .2)
    .map(([id,p]) => ({ name: defenders.get(id)!.playerName, ...p })).sort((a,b) => b.intercepted / b.total - a.intercepted / a.total).slice(0, 2);
  const ratings = new Map<string, number[]>();
  for (const fixture of recent) for (const [id, rating] of Object.entries(fixture.playerMatchRatings ?? {})) {
    if (!Number.isFinite(rating)) continue;
    ratings.set(id, [...(ratings.get(id) ?? []), rating]);
  }
  const lowerOutput = (findings.opponentObservedPlayers ?? []).flatMap(p => {
    const scores = ratings.get(p.playerId) ?? [];
    const average = scores.length ? scores.reduce((a,b) => a+b,0)/scores.length : 0;
    return scores.length >= 2 && average < 6.2 ? [{ ...p, average: Math.round(average*10)/10, matches: scores.length }] : [];
  }).sort((a,b) => a.average-b.average).slice(0,3);
  return { fixture: prep.fixture, opponent: prep.opponent, filed: Boolean(prep.report), findings, suggestedFormation, lowerOutput, pressureTargets,
    style, target, shapeRead, tradeOff: style === "High press"
      ? "A high press costs energy and leaves space behind."
      : style === "Counter attack" ? "Direct exits can concede possession."
      : "Patient build-up can be exposed to pressure." };
}

export function previewMatchPlan(career: Career, style: FootballStyle, formation: string) {
  const changed = buildReviewedMatchPlan(career, style, formation);
  const settings = (["pressingIntensity", "defensiveLine", "passingTempo", "attackingWidth", "defensiveCompactness"] as const)
    .map(key => ({ key, before: career[key], after: changed[key] }));
  const byId = new Map(career.players.filter(p => p.clubId === career.clubId).map(p => [p.id,p]));
  const oldRoles = getMatchFormationPoints(career.formation, true);
  const newRoles = getMatchFormationPoints(formation, true);
  const currentSlots = getManagedFormationSlots(career, career.lineup.flatMap(id => byId.has(id) ? [byId.get(id)!] : []));
  const slots = getManagedFormationSlots(changed, changed.lineup.flatMap(id => byId.has(id) ? [byId.get(id)!] : []));
  const reassigned = changed.lineup.flatMap(id => {
    const player = byId.get(id);
    const slot = slots.get(id);
    const previousSlot = currentSlots.get(id);
    const previousRole = previousSlot === undefined ? undefined : oldRoles[previousSlot]?.slotRole;
    const role = slot === undefined ? undefined : newRoles[slot]?.slotRole;
    return player && slot !== undefined ? [{ id, name: player.name, natural: player.position, slot, previousRole, role }] : [];
  }).sort((a,b) => a.slot-b.slot);
  const bySlot = new Map(reassigned.map(p => [p.slot, byId.get(p.id) ?? null]));
  const positionReport = getLineupPositionReport(changed, Array.from({ length: 11 }, (_, slot) => bySlot.get(slot) ?? null), formation);
  const changedSlots = reassigned.filter(p => p.previousRole !== p.role).length;
  return { career: changed, current: getSystemFamiliarity(career).team, proposed: getSystemFamiliarity(changed).team,
    settings, reassigned, changedSlots, mismatches: positionReport.outOfPosition, averagePositionFit: positionReport.averageFit };
}

function buildReviewedMatchPlan(career: Career, style: FootballStyle, formation: string): Career {
  let next = prepareSystemChange(career, { ...career, style, formation, activeTacticalSystemId: null });
  const oldPlan = career.tacticalPhasePlan ?? tacticalPhasePlanForStyle(career.style);
  const plan = tacticalPhasePlanForStyle(style);
  next = adjustTacticalPhase(next, oldPlan, "onBall", plan.onBall);
  next = adjustTacticalPhase(next, next.tacticalPhasePlan ?? oldPlan, "transition", plan.transition);
  next = adjustTacticalPhase(next, next.tacticalPhasePlan ?? oldPlan, "offBall", plan.offBall);
  const settings = style === "High press" ? [80, 70, 65, 55, 55]
    : style === "Counter attack" ? [38, 34, 70, 58, 72] : [50, 48, 40, 55, 65];
  const fields = ["pressingIntensity", "defensiveLine", "passingTempo", "attackingWidth", "defensiveCompactness"] as const;
  fields.forEach((field, i) => { next = adjustTacticalSetting(next, field, settings[i]); });
  return { ...next, tacticalPhasePlan: plan, activeTacticalSystemId: null };
}

/** Called only after the manager confirms the preview. */
export function applyReviewedMatchPlan(career: Career, style: FootballStyle, formation: string): Career {
  if (career.activeMatch || career.unemployed || career.ownershipCareer) return career;
  return buildReviewedMatchPlan(career, style, formation);
}
