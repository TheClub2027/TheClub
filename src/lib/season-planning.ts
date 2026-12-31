import type { Career, Player, PlayerLoan } from "./game";
import { tacticalPhasePlanForStyle } from "./game";
import { leagueDefinition } from "./league-pyramid";
import { analyseFixture, getAnalyticsFixtures, rankBriefCandidates } from "./analytics-centre";
import { buildMonthlyProfitAndLoss } from "./finance-report";
import { registrationPeriods } from "./registration-calendar";

export type RegistrationPlan = { season: number; clubId: string; playerIds: string[];
  italianChanges?: { outId: string; inId: string; keeper: boolean; effectiveDate?: string }[] };
export type RecruitmentPriority = { position: "GK" | "DEF" | "MID" | "FWD"; maxAge: number; maxFee: number; note: string };

/** Domestic senior list rules. Unmodelled competitions use the game defaults. */
export function getRegistrationPolicy(tier: number, country = "England") {
  // RFEF first- and second-division first-team licences are capped at 25.
  // Reserve call-ups and non-EU registration status require separate rules.
  // https://rfef.es/sites/default/files/2025-05/1262_Reglamento_General__Futbol__CD_24.04.2025__1_.pdf
  if (country.toLowerCase() === "spain" && tier <= 2) {
    return { seniorLimit: 25, nonHomegrownLimit: null, clubTrainedTarget: 0, associationTrainedTarget: 0,
      exemptUnderAge: 0, country, keepersExempt: false, countYoungLoans: false };
  }
  // Italy's top-tier model follows FIGC notice 245/A (effective July 2026).
  // https://files.figc.it/version/c:ZmQ5Yzc3MGItNDE1Ni00:YzdmYmQ0YjItMDY4MS00/245%20-%20Modifica%20disposizioni%20in%20materia%20di%20Tetto%20alle%20Rose.pdf
  if (country.toLowerCase() === "italy" && tier === 1) {
    return { seniorLimit: 25, nonHomegrownLimit: 17, clubTrainedTarget: 4, associationTrainedTarget: 4, exemptUnderAge: 23, country, keepersExempt: false, countYoungLoans: false };
  }
  // Premier League squad-list guidance and EFL regulation 44.9.
  // https://www.premierleague.com/en/news/4706140/
  // https://images.gc.eflservices.co.uk/85c28e90-daa3-11f0-83d9-834d55a9075a.pdf
  if (country.toLowerCase() === "england" && tier <= 4) {
    return { seniorLimit: tier <= 2 ? 25 : 22, nonHomegrownLimit: tier <= 2 ? 17 : 14,
      clubTrainedTarget: 0, associationTrainedTarget: 0, exemptUnderAge: 21, country, keepersExempt: tier >= 3, countYoungLoans: tier === 2 };
  }
  const seniorLimit = tier === 1 ? 25 : tier === 2 ? 28 : 30;
  return { seniorLimit, nonHomegrownLimit: tier === 1 ? 17 : null, clubTrainedTarget: 0, associationTrainedTarget: 0, exemptUnderAge: 21, country, keepersExempt: false, countYoungLoans: false };
}

/** FIGC 245/A treats a domestic loan as registration with the parent club.
 * For international loans the association holding the transfer is used. */
function italianTrainingClub(playerId: string, clubId: string, year: number, career: { playerLoans?: PlayerLoan[]; clubs?: Career["clubs"] }) {
  const loan = career.playerLoans?.find(l => l.playerId === playerId && l.loanClubId === clubId
    && l.startSeason <= year && (l.returnSeason ?? l.endSeason) >= year);
  if (!loan) return clubId;
  const parent = career.clubs?.find(c => c.id === loan.parentClubId);
  const borrower = career.clubs?.find(c => c.id === loan.loanClubId);
  return parent?.country === "Italy" && borrower?.country === "Italy" ? loan.parentClubId : clubId;
}

/** Training at the current club, distinct from training elsewhere in the association. */
export function isTrainedAtClub(player: Player, career: Pick<Career, "season"> & Partial<Pick<Career, "playerLoans" | "clubs">>) {
  const seasons = new Set<number>();
  for (const record of player.academyHistory ?? []) {
    if (record.clubId === player.clubId && record.age >= 15 && record.age <= 21) seasons.add(record.season);
  }
  for (const record of player.clubHistory ?? []) {
    if (!player.clubId || !record.clubId) continue;
    if (record.clubId !== player.clubId && !career.playerLoans?.some(l => l.playerId === player.id && l.loanClubId === record.clubId && l.parentClubId === player.clubId)) continue;
    for (let year = record.fromSeason; year <= Math.min(record.toSeason ?? career.season, record.fromSeason + 30); year++) {
      const age = player.age + year - career.season;
      if (age >= 15 && age <= 21 && italianTrainingClub(player.id, record.clubId, year, career) === player.clubId) seasons.add(year);
    }
  }
  return seasons.size >= 3;
}

export function isClubTrained(player: Player, career: Pick<Career, "clubs" | "season"> & Partial<Pick<Career, "playerLoans">>, country: string, clubCountries = new Map(career.clubs.map(c => [c.id, c.country]))) {
  const seasons = new Set<number>();
  const sameAssociation = (clubId: string) => {
    const other = clubCountries.get(clubId);
    return other === country || (["England", "Wales"].includes(country) && ["England", "Wales"].includes(other ?? ""));
  };
  for (const record of player.academyHistory ?? []) {
    if (record.clubId && sameAssociation(record.clubId) && record.age >= 15 && record.age <= 21) seasons.add(record.season);
  }
  for (const record of player.clubHistory ?? []) {
    if (!record.clubId || (country !== "Italy" && !sameAssociation(record.clubId))) continue;
    const end = record.toSeason ?? career.season;
    for (let year = record.fromSeason; year <= Math.min(end, record.fromSeason + 30); year++) {
      const age = player.age + year - career.season;
      const trainingClub = country === "Italy" ? italianTrainingClub(player.id, record.clubId, year, career) : record.clubId;
      if (age >= 15 && age <= 21 && sameAssociation(trainingClub)) seasons.add(year);
    }
  }
  return seasons.size >= 3;
}

export function registrationContext(career: Career, clubPlayers?: Player[], clubCountries?: Map<string, string>) {
  const club = career.clubs.find(c => c.id === career.clubId);
  const policy = getRegistrationPolicy(leagueDefinition(club?.leagueId).tier, club?.country);
  // Reserve and academy players enter the senior list only after promotion.
  const players = (clubPlayers ?? career.players).filter(p => p.clubId === career.clubId && !p.retired && p.age >= 16
    && (!p.squadLevel || p.squadLevel === "First team"));
  const countries = clubCountries ?? new Map(career.clubs.map(c => [c.id, c.country]));
  const trained = new Set(players.filter(p => isClubTrained(p, career, club?.country ?? "", countries)).map(p => p.id));
  const plan = career.registrationPlansByClub?.[career.clubId] ?? career.registrationPlan;
  const saved = plan?.season === career.season && plan.clubId === career.clubId ? plan.playerIds : null;
  const youngLoans = new Set((career.playerLoans ?? []).filter(l => l.status === "Active" && l.loanClubId === career.clubId).map(l => l.playerId));
  const exemptByAge = (p: Player) => {
    if (policy.exemptUnderAge === 0) return false;
    if (policy.keepersExempt && p.position === "GK") return true;
    if (policy.countYoungLoans && youngLoans.has(p.id)) return false;
    if (p.dateOfBirth && (policy.country.toLowerCase() === "england" && leagueDefinition(club?.leagueId).tier <= 4 || policy.exemptUnderAge === 23)) {
      const cutoffYear = 2025 + career.season - policy.exemptUnderAge + (policy.exemptUnderAge === 23 ? 1 : 0);
      return p.dateOfBirth >= `${cutoffYear}-01-01`;
    }
    return policy.exemptUnderAge === 23 ? p.age < 23 : p.age <= policy.exemptUnderAge;
  };
  const senior = players.filter(p => !exemptByAge(p));
  const clubTrained = new Set(players.filter(p => isTrainedAtClub(p, career)).map(p => p.id));
  let nonHomegrown = 0;
  const chosen: string[] = [];
  const needKeeper = !players.some(p => exemptByAge(p) && p.position === "GK");
  const ranked = [...senior].sort((a, b) => {
    // Reserve room for a senior goalkeeper when no exempt keeper exists.
    return (needKeeper ? Number(b.position === "GK") - Number(a.position === "GK") : 0) || b.overall - a.overall || a.id.localeCompare(b.id);
  });
  const clubReserved = ranked.filter(p => clubTrained.has(p.id)).slice(0, policy.clubTrainedTarget);
  const associationReserved = ranked.filter(p => trained.has(p.id) && !clubTrained.has(p.id)).slice(0, policy.associationTrainedTarget ?? 0);
  const reserved = [...clubReserved, ...associationReserved];
  for (const p of [...reserved, ...ranked.filter(p => !reserved.includes(p))]) {
    if (chosen.length >= policy.seniorLimit) break;
    const trainedSoFar = chosen.filter(id => clubTrained.has(id)).length;
    const associationSoFar = chosen.filter(id => trained.has(id) && !clubTrained.has(id)).length;
    const remainingReserved = Math.max(0, policy.clubTrainedTarget - trainedSoFar)
      + Math.max(0, (policy.associationTrainedTarget ?? 0) - associationSoFar);
    const fillsReserved = (clubTrained.has(p.id) && trainedSoFar < policy.clubTrainedTarget)
      || (trained.has(p.id) && !clubTrained.has(p.id) && associationSoFar < (policy.associationTrainedTarget ?? 0));
    if (!fillsReserved && chosen.length >= policy.seniorLimit - remainingReserved) continue;
    if (!trained.has(p.id) && !clubTrained.has(p.id) && policy.nonHomegrownLimit !== null && nonHomegrown >= policy.nonHomegrownLimit) continue;
    chosen.push(p.id);
    if (!trained.has(p.id) && !clubTrained.has(p.id)) nonHomegrown++;
  }
  const selected = new Set(saved ?? chosen);
  // FIGC requires notice by the previous day for out-of-window changes,
  // with goalkeeper-for-goalkeeper changes permitted before kick-off.
  const today = career.calendarDate ?? `${2025 + career.season}-07-01`;
  const effectiveSelected = new Set(selected);
  if (saved && plan?.italianChanges) {
    for (const change of [...plan.italianChanges].reverse()) {
      if (change.effectiveDate && change.effectiveDate > today) {
        effectiveSelected.delete(change.inId);
        effectiveSelected.add(change.outId);
      }
    }
  }
  const registered = senior.filter(p => selected.has(p.id));
  const foreignCount = registered.filter(p => !trained.has(p.id) && !clubTrained.has(p.id)).length;
  const clubTrainedCount = registered.filter(p => clubTrained.has(p.id)).length;
  const associationCount = registered.filter(p => trained.has(p.id) && !clubTrained.has(p.id)).length;
  const errors = [];
  if (registered.length > policy.seniorLimit) errors.push(`Senior list exceeds ${policy.seniorLimit} players.`);
  if (policy.nonHomegrownLimit !== null && foreignCount > policy.nonHomegrownLimit) errors.push(`Non-homegrown list exceeds ${policy.nonHomegrownLimit} players.`);
  const reservedShortfall = Math.max(0, policy.clubTrainedTarget - clubTrainedCount)
    + Math.max(0, (policy.associationTrainedTarget ?? 0) - associationCount);
  if (registered.length > policy.seniorLimit - reservedShortfall)
    errors.push("List exceeds the limit after reserving club and association-trained places.");
  const exempt = players.filter(exemptByAge);
  return { policy, players, senior, trained, clubTrained, selected, effectiveSelected, hasPendingItalianChanges: [...(plan?.italianChanges ?? [])].some(change => Boolean(change.effectiveDate && change.effectiveDate > today)), suggested: chosen, registered, foreignCount, errors,
    exempt, exemptIds: new Set(exempt.map(p => p.id)), confirmed: saved !== null };
}

export function canRegisterPlayer(career: Career, player: Player) {
  if (player.clubId !== career.clubId) return true;
  return isRegisteredForLeague(player, registrationContext(career));
}

/** Use the same list and exemptions for starting XIs, benches and substitutions. */
export function isRegisteredForLeague(player: Player, context: ReturnType<typeof registrationContext>) {
  return (!player.squadLevel || player.squadLevel === "First team")
    && (context.exemptIds.has(player.id) || (!context.errors.length && (context.hasPendingItalianChanges ? context.effectiveSelected : context.selected).has(player.id)));
}

export function saveRegistration(career: Career, ids: string[]): Career {
  const context = registrationContext(career);
  if (italianRegistrationLocked(career)) return career;
  return validateAndSaveRegistration(career, ids);
}

function validateAndSaveRegistration(career: Career, ids: string[]): Career {
  const context = registrationContext(career);
  const allowed = new Set(context.senior.map(p => p.id));
  const unique = [...new Set(ids)];
  if (unique.some(id => !allowed.has(id)) || unique.length > context.policy.seniorLimit) return career;
  const foreign = unique.filter(id => !context.trained.has(id) && !context.clubTrained.has(id)).length;
  if (context.policy.nonHomegrownLimit !== null && foreign > context.policy.nonHomegrownLimit) return career;
  const clubTrainedCount = unique.filter(id => context.clubTrained.has(id)).length;
  const associationCount = unique.filter(id => context.trained.has(id) && !context.clubTrained.has(id)).length;
  const reservedShortfall = Math.max(0, context.policy.clubTrainedTarget - clubTrainedCount)
    + Math.max(0, (context.policy.associationTrainedTarget ?? 0) - associationCount);
  if (unique.length > context.policy.seniorLimit - reservedShortfall) return career;
  const previous = career.registrationPlansByClub?.[career.clubId] ?? career.registrationPlan;
  const plan: RegistrationPlan = { season: career.season, clubId: career.clubId, playerIds: unique,
    ...(previous?.season === career.season && previous.clubId === career.clubId && previous.italianChanges
      ? { italianChanges: previous.italianChanges } : {}) };
  return { ...career, registrationPlan: plan, registrationPlansByClub: { ...career.registrationPlansByClub, [career.clubId]: plan } };
}

/** FIGC 245/A §§3–7. The ordinary list can change through the day after
 * a transfer window closes. Outside it, individual replacements are limited. */
export function italianRegistrationLocked(career: Career) {
  const club = career.clubs.find(c => c.id === career.clubId);
  if (club?.country.toLowerCase() !== "italy" || leagueDefinition(club.leagueId).tier !== 1) return false;
  const today = career.calendarDate ?? `${2025 + career.season}-07-01`;
  const plan = career.registrationPlansByClub?.[career.clubId] ?? career.registrationPlan;
  if (!plan || plan.season !== career.season || plan.clubId !== career.clubId) return false;
  const first = career.fixtures.filter(f => f.season === career.season && f.leagueId === club.leagueId && (!f.competition || f.competition === "league"))
    .map(f => f.date).sort()[0];
  if (!first || today < first) return false;
  const year = Number(today.slice(0, 4));
  const periods = [...registrationPeriods("Italy", year - 1), ...registrationPeriods("Italy", year)];
  return !periods.some(p => {
    const end = new Date(p.closes + "T12:00:00Z");
    end.setUTCDate(end.getUTCDate() + 1);
    return today >= p.opens && today <= end.toISOString().slice(0, 10);
  });
}

export function replaceItalianRegisteredPlayer(career: Career, outId: string, inId: string): Career {
  if (!italianRegistrationLocked(career)) return career;
  const context = registrationContext(career);
  const plan = career.registrationPlansByClub?.[career.clubId] ?? career.registrationPlan;
  if (!plan || plan.season !== career.season || plan.clubId !== career.clubId || !plan.playerIds.includes(outId) || plan.playerIds.includes(inId)) return career;
  const outgoing = career.players.find(p => p.id === outId);
  const incoming = context.senior.find(p => p.id === inId);
  if (!outgoing || !incoming) return career;
  const keeper = outgoing.position === "GK" && incoming.position === "GK";
  const changes = plan.italianChanges ?? [];
  // Departed players may be removed under §6(d); ordinary outfield
  // replacements consume one of the two discretionary changes under §6(e).
  const departed = outgoing.clubId !== career.clubId || outgoing.retired;
  if (!keeper && !departed && changes.some(change => change.outId === inId && change.inId === outId)) return career;
  if (!keeper && !departed && (outgoing.position === "GK" || changes.filter(c => !c.keeper).length >= 2)) return career;
  const next = validateAndSaveRegistration(career, plan.playerIds.map(id => id === outId ? inId : id));
  if (next === career) return career;
  const updated = next.registrationPlansByClub![career.clubId];
  // Do not count a departed-player replacement as a discretionary change.
  const today = career.calendarDate ?? `${2025 + career.season}-07-01`;
  const effective = new Date(today + "T12:00:00Z");
  if (!keeper) effective.setUTCDate(effective.getUTCDate() + 1);
  updated.italianChanges = [...changes, { outId, inId, keeper: keeper || Boolean(departed), effectiveDate: effective.toISOString().slice(0, 10) }];
  return next;
}

export function saveRecruitmentPriorities(career: Career, priorities: RecruitmentPriority[]): Career {
  const valid = new Set(["GK", "DEF", "MID", "FWD"]);
  if (priorities.length > 8 || priorities.some(p => !valid.has(p.position) || !Number.isFinite(p.maxFee) || p.maxFee < 0 || !Number.isInteger(p.maxAge) || p.maxAge < 16 || p.maxAge > 45)) return career;
  return { ...career, recruitmentPrioritiesByClub: { ...career.recruitmentPrioritiesByClub, [career.clubId]: priorities.map(p => ({ ...p, note: p.note.slice(0, 160) })) } };
}

export function getRecruitmentPriorities(career: Career) {
  return career.recruitmentPrioritiesByClub?.[career.clubId] ?? career.recruitmentPriorities ?? [];
}

export function getPriorityCandidates(career: Career, priority: RecruitmentPriority) {
  const reports = rankBriefCandidates(career, { id: "priority", title: "Recruitment priority", position: priority.position,
    minimumAbility: 1, minimumPotential: 1, maxValue: priority.maxFee, notes: priority.note });
  return reports.filter(r => r.player.age <= priority.maxAge).slice(0, 5);
}

export function getSquadNeeds(career: Career) {
  const players = career.players.filter(p => p.clubId === career.clubId && !p.retired && p.age >= 16 && (!p.squadLevel || p.squadLevel === "First team"));
  return (["GK", "DEF", "MID", "FWD"] as const).map(position => {
    const group = players.filter(p => p.position === position);
    const expiring = group.filter(p => p.contractYears <= 1).length;
    const young = group.filter(p => p.age <= 21 && p.potential >= 70).length;
    return { position, count: group.length, expiring, young, priority: group.length === 0 ? "Critical" : expiring >= Math.ceil(group.length / 2) ? "Review contracts" : "Covered" };
  });
}

export function getSeasonPlan(career: Career) {
  const today = career.calendarDate ?? `${2025 + career.season}-07-01`;
  const fixtures = [...career.fixtures, ...(career.domesticCupFixtures ?? []), ...(career.continentalFixtures ?? [])]
    .filter(f => !f.played && (f.homeClubId === career.clubId || f.awayClubId === career.clubId) && f.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date));
  const club = career.clubs.find(c => c.id === career.clubId);
  const window = fixtures.slice(0, 12);
  return { today, fixtures: window.map((f, index) => ({ ...f,
    opponent: career.clubs.find(c => c.id === (f.homeClubId === career.clubId ? f.awayClubId : f.homeClubId))?.name ?? "Unknown club",
    home: f.homeClubId === career.clubId,
    restDays: index ? Math.max(0, Math.round((Date.parse(f.date) - Date.parse(window[index - 1].date)) / 86400000) - 1) : null,
    workloadAdvice: index && Date.parse(f.date) - Date.parse(window[index - 1].date) <= 3 * 86400000 ? "Short turnaround · consider rotation" : "Normal preparation",
  })), registration: registrationContext(career), balance: club?.balance ?? 0 };
}

/** Recommendations are tied to recorded events, with uncertainty made explicit. */
export function getReviewActions(career: Career, fixtureId?: string) {
  const fixtures = getAnalyticsFixtures(career);
  const fixture = fixtures.find(f => f.id === fixtureId) ?? fixtures[0];
  if (!fixture) return null;
  const analysis = analyseFixture(fixture, career.clubId);
  const actions: { title: string; evidence: string; suggestion: string; focus: "Possession" | "High press" | "Counter attack" }[] = [];
  const s = analysis.summary;
  if (s.passAccuracy !== null && s.classifiedPasses >= 10 && s.passAccuracy < 75) actions.push({ title: "Protect possession", evidence: `${s.passAccuracy}% completion across ${s.classifiedPasses} classified passes.`, suggestion: "Consider a calmer passing approach and review passing options.", focus: "Possession" });
  if (analysis.pressing.attempts >= 5 && (analysis.pressing.success ?? 100) < 35) actions.push({ title: "Review the press", evidence: `${analysis.pressing.wins} wins from ${analysis.pressing.attempts} recorded pressure contests.`, suggestion: "A coordinated press may help. Check stamina and defensive cover first.", focus: "High press" });
  if (analysis.opposition.expectedGoals > s.expectedGoals && analysis.opposition.shots >= 4) actions.push({ title: "Review defensive transitions", evidence: `Opposition produced ${analysis.opposition.expectedGoals.toFixed(2)} xG from ${analysis.opposition.shots} shots.`, suggestion: "Consider a compact block and a counter outlet. Review the chances before changing shape.", focus: "Counter attack" });
  return { fixture, confidence: analysis.confidence, actions };
}

export function applyReviewFocus(career: Career, focus: "Possession" | "High press" | "Counter attack"): Career {
  return { ...career, style: focus, tacticalPhasePlan: tacticalPhasePlanForStyle(focus), ...(focus === "Possession" ? { passingTempo: 40 } : focus === "High press" ? { pressingIntensity: 75, defensiveLine: 60 } : { defensiveLine: 35, pressingIntensity: 40 }) };
}

export type CashScenario = "Conservative" | "Expected" | "Optimistic";
/** Transparent planning estimate using current commitments and recent operating cash flow. */
export function forecastCash(career: Career, scenario: CashScenario) {
  const club = career.clubs.find(c => c.id === career.clubId);
  if (!club) return [];
  const wages = career.players.filter(p => p.clubId === club.id && !p.retired && p.age >= 16).reduce((n, p) => n + p.wage * 52 / 12, 0);
  const today = career.calendarDate ?? `${2025 + career.season}-07-01`;
  const periods = buildMonthlyProfitAndLoss(career.finance, today);
  const samples = Math.max(1, periods.length);
  const revenue = periods.length ? periods.reduce((n, p) => n + p.income, 0) / samples : club.sponsorAnnual / 12;
  const costs = periods.reduce((n, p) => n + p.expenditureLines.filter(l => !/wage|salary|payroll|debt repayment/i.test(l.label)).reduce((s, l) => s + l.amount, 0), 0) / samples;
  const factor = scenario === "Conservative" ? 0.8 : scenario === "Optimistic" ? 1.15 : 1;
  let balance = club.balance;
  return Array.from({ length: 12 }, (_, i) => {
    const monthEnd = new Date(today + "T12:00:00Z");
    monthEnd.setUTCDate(1);
    monthEnd.setUTCMonth(monthEnd.getUTCMonth() + i + 1);
    const monthStart = new Date(monthEnd); monthStart.setUTCMonth(monthStart.getUTCMonth() - 1);
    const start = monthStart.toISOString().slice(0, 7);
    const daysInMonth = (monthEnd.getTime() - monthStart.getTime()) / 86400000;
    const remainingDays = i === 0 ? (monthEnd.getTime() - new Date(today + "T12:00:00Z").getTime()) / 86400000 : daysInMonth;
    const fraction = Math.max(0, Math.min(1, remainingDays / daysInMonth));
    let outgoing = 0, incoming = 0;
    for (const plan of career.transferInstallments ?? []) {
      if (plan.buyerClubId !== club.id && plan.sellerClubId !== club.id) continue;
      const due = new Date(plan.nextDueDate + "T12:00:00Z");
      for (let remaining = plan.installmentsRemaining; remaining > 0 && Number.isFinite(due.getTime()); remaining--) {
        const dueDate = due.toISOString().slice(0, 10);
        // Unsettled overdue instalments are collected on the next calendar advance.
        if (dueDate.slice(0, 7) === start || (i === 0 && dueDate < today)) {
          const amount = remaining === 1 ? plan.finalInstallmentAmount : plan.installmentAmount;
          if (plan.buyerClubId === club.id) outgoing += amount;
          if (plan.sellerClubId === club.id) incoming += amount;
        }
        due.setUTCDate(due.getUTCDate() + 30);
      }
    }
    const projectedIncome = Math.round(revenue * factor * fraction + incoming);
    const projectedCosts = Math.round((costs + wages) * fraction + outgoing);
    balance += projectedIncome - projectedCosts;
    return { month: i + 1, income: projectedIncome, costs: projectedCosts, balance: Math.round(balance) };
  });
}
