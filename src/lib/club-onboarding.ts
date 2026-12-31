import type { Career } from "./game";
import { ambitionForTarget } from "./club-ambition";

export type DisciplinePolicy = "Private review" | "Standard" | "Strict";
export const DISCIPLINE_INCIDENTS = ["Missed training", "Late for training", "Yellow card", "Red card", "AWOL", "Poor attitude"] as const;
export const DISCIPLINE_ACTIONS = ["No action", "Private warning", "£100 fine", "£250 fine", "£500 fine", "£1,000 fine", "Demote to reserves"] as const;
export type DisciplineIncident = typeof DISCIPLINE_INCIDENTS[number];
export type DisciplineAction = typeof DISCIPLINE_ACTIONS[number];
export type DisciplineRules = Record<DisciplineIncident, DisciplineAction>;
export function defaultDisciplineRules(policy: DisciplinePolicy = "Standard"): DisciplineRules {
  if (policy === "Private review") return Object.fromEntries(DISCIPLINE_INCIDENTS.map(i => [i, "Private warning"])) as DisciplineRules;
  if (policy === "Strict") return { "Missed training": "£1,000 fine", "Late for training": "£250 fine", "Yellow card": "£100 fine", "Red card": "£1,000 fine", AWOL: "Demote to reserves", "Poor attitude": "£500 fine" };
  return { "Missed training": "£500 fine", "Late for training": "£100 fine", "Yellow card": "No action", "Red card": "£250 fine", AWOL: "Demote to reserves", "Poor attitude": "Private warning" };
}
export type ClubOnboarding = {
  clubId: string; season: number; originalTarget: number; target: number;
  boardStatus: "pending" | "countered" | "agreed"; discipline: DisciplinePolicy | null;
  introduction?: "Supportive" | "Ambitious" | "Direct";
  disciplineRules?: DisciplineRules;
  sanctions: { id: string; playerId: string; name: string; kind: "Fine" | "Warning" | "Appeal" | "Demotion"; amount: number; detail: string }[];
};

export function newClubOnboarding(career: Career): ClubOnboarding {
  const club = career.clubs.find(c => c.id === career.clubId);
  const target = Math.max(1, club?.targetPosition ?? 1);
  return { clubId: career.clubId, season: career.season, originalTarget: target, target, boardStatus: "pending", discipline: null, sanctions: [] };
}

export function currentClubOnboarding(career: Career) {
  return career.clubOnboarding?.clubId === career.clubId ? career.clubOnboarding : newClubOnboarding(career);
}

export function decideClubTarget(career: Career, target: number): Career {
  if (career.unemployed || career.ownershipCareer) return career;
  const state = currentClubOnboarding(career);
  const club = career.clubs.find(c => c.id === career.clubId);
  const size = career.clubs.filter(c => c.leagueId === club?.leagueId).length;
  if (!club || state.boardStatus === "agreed" || !Number.isInteger(target) || target < 1 || target > size) return career;
  // The board will entertain a modest revision. Larger reductions need a counteroffer.
  const maximum = Math.min(size, state.originalTarget + Math.max(2, Math.round(size * .18)));
  const agreed = target <= maximum;
  const acceptedTarget = agreed ? target : maximum;
  return { ...career, clubOnboarding: { ...state, target: acceptedTarget, boardStatus: agreed ? "agreed" : "countered" },
    ...(agreed ? { clubs: career.clubs.map(c => c.id === club.id ? { ...c, targetPosition: target, ambition: ambitionForTarget(target, size) } : c),
      managerContract: career.managerContract ? { ...career.managerContract, targetPosition: target } : career.managerContract } : {}) };
}

export function setClubDiscipline(career: Career, policy: DisciplinePolicy): Career {
  if (career.unemployed || career.ownershipCareer || !["Private review", "Standard", "Strict"].includes(policy)) return career;
  return { ...career, clubOnboarding: { ...currentClubOnboarding(career), discipline: policy, disciplineRules: defaultDisciplineRules(policy) } };
}

export function setDisciplineRules(career: Career, rules: DisciplineRules): Career {
  if (career.unemployed || career.ownershipCareer || !DISCIPLINE_INCIDENTS.every(i => DISCIPLINE_ACTIONS.includes(rules[i]))) return career;
  const state = currentClubOnboarding(career);
  return { ...career, clubOnboarding: { ...state, discipline: state.discipline ?? "Standard", disciplineRules: { ...rules } } };
}

/** Apply a recorded incident once. Competition bans remain governed by competition rules. */
export function applyClubDiscipline(career: Career, event: { id: string; playerId: string; incident: DisciplineIncident }): Career {
  if (career.unemployed || career.ownershipCareer || !DISCIPLINE_INCIDENTS.includes(event.incident)) return career;
  const state = currentClubOnboarding(career);
  const player = career.players.find(p => p.id === event.playerId && p.clubId === career.clubId);
  if (!state.discipline || !player || state.sanctions.some(s => s.id === event.id)) return career;
  const action = (state.disciplineRules ?? defaultDisciplineRules(state.discipline))[event.incident];
  if (action === "No action") return career;
  const amount = Number(action.replace(/[^0-9]/g, "")) || 0;
  const kind = action === "Demote to reserves" ? "Demotion" as const : amount ? "Fine" as const : "Warning" as const;
  const sanction = { id: event.id, playerId: player.id, name: player.name, kind, amount, detail: `${event.incident} · ${action}` };
  return { ...career, clubOnboarding: { ...state, sanctions: [...state.sanctions, sanction] },
    clubs: career.clubs.map(c => c.id === career.clubId ? { ...c, balance: c.balance + amount } : c),
    lineup: kind === "Demotion" ? career.lineup?.filter(id => id !== player.id) : career.lineup,
    players: career.players.map(p => p.id === player.id ? { ...p, ...(kind === "Demotion" ? { squadLevel: "Reserves" as const } : {}), morale: Math.max(0, p.morale - (kind === "Demotion" ? 6 : amount ? 2 : 0)), managerRapport: Math.max(0, (p.managerRapport ?? 50) - (kind === "Demotion" ? 4 : amount ? 2 : 0)) } : p) };
}

/** Stable, low-frequency training incidents, evaluated once per player and date. */
export function trainingDisciplineIncident(player: { id: string; morale: number; professionalism?: number }, date: string): DisciplineIncident | null {
  const seed = `${player.id}:${date}:training-discipline`;
  let hash = 2166136261;
  for (const char of seed) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  const roll = (hash >>> 0) % 10000;
  const risk = Math.max(0.5, Math.min(2, (110 - (player.professionalism ?? 65)) / 35));
  if (roll < 12 * risk) return "AWOL";
  if (roll < 40 * risk) return "Missed training";
  if (roll < 100 * risk) return "Late for training";
  if (player.morale < 55 && roll < 165 * risk) return "Poor attitude";
  return null;
}

export function introduceManager(career: Career, tone: NonNullable<ClubOnboarding["introduction"]>): Career {
  if (career.unemployed || career.ownershipCareer || !["Supportive", "Ambitious", "Direct"].includes(tone)) return career;
  const state = currentClubOnboarding(career);
  if (state.introduction) return career;
  return { ...career, clubOnboarding: { ...state, introduction: tone }, players: career.players.map(p => p.clubId === career.clubId && p.age >= 16
    ? { ...p, morale: Math.max(0, Math.min(100, p.morale + (tone === "Supportive" ? 2 : tone === "Ambitious" ? 1 : 0))),
      managerRapport: Math.max(0, Math.min(100, (p.managerRapport ?? 50) + (tone === "Supportive" ? 2 : tone === "Direct" ? 1 : 0))) } : p) };
}

/** Apply once to the match simulation's owned career copy. Suspensions remain separate. */
export function recordClubDismissal(career: Career, event: { id: string; playerId?: string; clubId?: string | null; playerName?: string }): Career {
  if (event.clubId !== career.clubId || !event.playerId || career.unemployed || career.ownershipCareer) return career;
  const state = currentClubOnboarding(career);
  if (!state.discipline || state.sanctions.some(s => s.id === event.id)) return career;
  if (state.disciplineRules) {
    const players = career.players;
    const next = applyClubDiscipline(career, { id: event.id, playerId: event.playerId, incident: "Red card" });
    const updated = next.players.find(p => p.id === event.playerId);
    const original = players.find(p => p.id === event.playerId);
    if (updated && original) Object.assign(original, updated);
    next.players = players;
    Object.assign(career, next);
    return career;
  }
  const player = career.players.find(p => p.id === event.playerId && p.clubId === career.clubId);
  if (!player) return career;
  const amount = state.discipline === "Private review" ? 0 : Math.round(player.wage * (state.discipline === "Strict" ? .5 : .25));
  const sanction = { id: event.id, playerId: player.id, name: player.name, kind: amount ? "Fine" as const : "Warning" as const, amount,
    detail: "Dismissal reviewed under the club discipline policy." };
  career.clubOnboarding = { ...state, sanctions: [...state.sanctions, sanction] };
  const club = career.clubs.find(c => c.id === career.clubId);
  if (club) club.balance += amount;
  player.morale = Math.max(0, player.morale - (amount ? 2 : 0));
  player.managerRapport = Math.max(0, (player.managerRapport ?? 50) - (amount ? 2 : 0));
  return career;
}

/** A club can appeal a straight red once. The result is stable across reloads. */
export function appealClubSuspension(career: Career, playerId: string): Career {
  const player = career.players.find(p => p.id === playerId && p.clubId === career.clubId);
  const ban = player?.suspensionBans?.find(b => b.reason === "straight-red" && b.remainingMatches > 0 && !b.appealed);
  if (!player || !ban || career.unemployed || career.ownershipCareer) return career;
  const state = currentClubOnboarding(career);
  const id = "appeal-" + player.id + "-" + career.season + "-" + career.round;
  const hash = [...id].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 17);
  const accepted = hash % 100 < 28;
  const remaining = accepted ? Math.max(0, ban.remainingMatches - 1) : ban.remainingMatches;
  const updated = { ...ban, remainingMatches: remaining, appealed: true };
  const bans = player.suspensionBans!.map(b => b === ban ? updated : b);
  return { ...career, players: career.players.map(p => p.id === playerId ? { ...p, suspensionBans: bans,
    suspensionMatchesRemaining: bans.reduce((n, b) => n + b.remainingMatches, 0) } : p),
    clubOnboarding: { ...state, sanctions: [...state.sanctions, { id, playerId, name: player.name, kind: "Appeal", amount: 0,
      detail: accepted ? "Appeal upheld · ban reduced by one match." : "Appeal dismissed · original ban stands." }] } };
}
