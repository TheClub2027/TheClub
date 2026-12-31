export type AIManagerSpell = { clubId: string; clubName: string; startSeason: number; startRound: number;
  endSeason: number | null; endRound: number | null; endReason?: string; weeklyWage: number;
  matches: number; wins: number; draws: number; losses: number; titles: string[]; promotions: number; promotionSeasons?: number[];
  youthDebuts: string[]; transferIds: string[]; contractEndSeason?: number };
export type AIManagerCareer = { id: string; name: string; reputation: number; qualifications: string[];
  tacticalPreference: string; status: "Employed" | "Available" | "Retired"; spells: AIManagerSpell[] };

export type ManagerShortlistEntry = {
  id: string; name: string; score: number; styleFit: boolean; reputation: number;
  interview: number; weeklyWage: number; previousDismissals: number; compensation: number;
};

/** Estimate the cost of releasing an employed manager from the remaining deal. */
export function managerMoveTerms(input: { currentWage: number; proposedWage: number; remainingSeasons: number; employed: boolean }) {
  const weeklyWage = Math.max(250, Math.round(Math.max(input.currentWage, input.proposedWage) / 250) * 250);
  const compensation = input.employed ? Math.round(Math.max(0, input.currentWage) * Math.min(52, Math.max(4, input.remainingSeasons * 13))) : 0;
  return { weeklyWage, compensation };
}

/** Rank the board's interviewees using football fit and a repeatable interview assessment. */
export function rankManagerShortlist(candidates: {
  id: string; name: string; ability: number; experience: number; reputation: number;
  styleFit: boolean; previousDismissals: number; wage: number; interviewRoll: number; compensation?: number;
}[], clubReputation: number): ManagerShortlistEntry[] {
  return candidates.map(candidate => {
    const interview = Math.max(1, Math.min(99, Math.round(candidate.ability * .55
      + Math.min(30, candidate.experience) * .65 + (candidate.styleFit ? 8 : 0)
      + (Math.max(0, Math.min(1, candidate.interviewRoll)) - .5) * 12)));
    const score = aiManagerHiringScore(candidate.ability, candidate.experience, candidate.reputation,
      clubReputation, candidate.styleFit, candidate.previousDismissals) * .75 + interview * .25;
    return { id: candidate.id, name: candidate.name, score: Math.round(score * 10) / 10,
      styleFit: candidate.styleFit, reputation: candidate.reputation, interview,
      weeklyWage: candidate.wage, previousDismissals: candidate.previousDismissals, compensation: candidate.compensation ?? 0 };
  }).sort((a, b) => b.score - a.score || a.id.localeCompare(b.id)).slice(0, 5);
}

export function appointAIManager(previous: AIManagerCareer | undefined, input: { id: string; name: string; ability: number;
  style: string; clubId: string; clubName: string; season: number; round: number; wage: number }): AIManagerCareer {
  const record: AIManagerCareer = previous ? structuredClone(previous) : { id: input.id, name: input.name,
    reputation: input.ability, qualifications: [], tacticalPreference: input.style, status: "Available", spells: [] };
  if (record.status === "Retired" || record.spells.some(spell => spell.endSeason === null)) return record;
  record.status = "Employed";
  record.spells.push({ clubId: input.clubId, clubName: input.clubName, startSeason: input.season, startRound: input.round,
    endSeason: null, endRound: null, weeklyWage: input.wage, matches: 0, wins: 0, draws: 0, losses: 0,
    titles: [], promotions: 0, youthDebuts: [], transferIds: [], contractEndSeason: input.season + 3 });
  return record;
}

export function assessAIManagerApproach(input: { reputation: number; clubReputation: number; currentClubReputation: number; wins: number; matches: number; wage: number; offeredWage: number; dismissed: number; seed: number }) {
  const winRate = input.matches ? input.wins / input.matches : .4;
  const ambition = input.clubReputation - input.currentClubReputation;
  const payRise = (input.offeredWage - input.wage) / Math.max(500, input.wage);
  const interview = Math.max(0, Math.min(100, Math.round(input.reputation * .55 + winRate * 30 + Math.min(15, Math.max(0, ambition)) - input.dismissed * 3)));
  const willing = ambition >= 5 && input.reputation + 16 >= input.clubReputation && payRise >= 0 && interview + input.seed * 12 >= 54;
  return { willing, interview, accepted: willing && interview >= 58 };
}

export function retireAvailableAIManager(record: AIManagerCareer, age: number, season: number, roll: number): AIManagerCareer {
  if (record.status !== "Available" || age < 63 || roll >= Math.min(.9, (age - 62) * .065)) return record;
  return { ...record, status: "Retired" };
}

export function endAIManagerSpell(record: AIManagerCareer, season: number, round: number, reason: string): AIManagerCareer {
  const next = structuredClone(record);
  const spell = next.spells.findLast(item => item.endSeason === null);
  if (spell) { spell.endSeason = season; spell.endRound = round; spell.endReason = reason; }
  next.status = "Available";
  return next;
}

export function recordAIManagerSeason(record: AIManagerCareer, season: number, clubId: string, title: string | null, promoted: boolean, transfers: string[], youthDebuts: string[]): AIManagerCareer {
  const next = structuredClone(record);
  const spell = next.spells.findLast(item => item.clubId === clubId && item.startSeason <= season && (item.endSeason === null || item.endSeason >= season));
  if (!spell) return record;
  if (title && !spell.titles.includes(`${season}:${title}`)) spell.titles.push(`${season}:${title}`);
  if (promoted && !spell.promotionSeasons?.includes(season)) {
    spell.promotionSeasons ??= [];
    spell.promotionSeasons.push(season);
    spell.promotions = spell.promotionSeasons.length;
  }
  spell.transferIds = [...new Set([...spell.transferIds, ...transfers])];
  spell.youthDebuts = [...new Set([...spell.youthDebuts, ...youthDebuts])];
  return next;
}

export function recordAIManagerResult(record: AIManagerCareer, result: "win" | "draw" | "loss"): AIManagerCareer {
  const next = structuredClone(record);
  const spell = next.spells.findLast(item => item.endSeason === null);
  if (!spell || next.status !== "Employed") return record;
  spell.matches++;
  if (result === "win") spell.wins++; else if (result === "draw") spell.draws++; else spell.losses++;
  if (spell.matches % 10 === 0) next.reputation = Math.max(1, Math.min(99, next.reputation + (spell.wins / spell.matches > .6 ? 2 : spell.wins / spell.matches < .25 ? -2 : 0)));
  return next;
}

export function aiManagerHiringScore(ability: number, experience: number, reputation: number, clubReputation: number, styleFit: boolean, previousDismissals: number) {
  return ability * .52 + reputation * .28 + Math.min(30, experience) * .4 + (styleFit ? 7 : 0)
    - Math.max(0, clubReputation - reputation - 12) * .45 - Math.min(6, previousDismissals) * 1.5;
}
export function reviewAIManagerContract(record: AIManagerCareer, input: {
  season: number; boardTrust: number; position: number; target: number; clubReputation: number; roll: number;
}): { decision: "Continue" | "Renew" | "Expire"; reason: string } {
  const spell = record.spells.findLast(item => item.endSeason === null);
  if (record.status !== "Employed" || !spell || spell.contractEndSeason === undefined || spell.contractEndSeason > input.season)
    return { decision: "Continue", reason: "Contract remains active" };
  const winRate = spell.matches ? spell.wins / spell.matches : .4;
  const positionEffect = Math.max(-18, Math.min(18, (input.target - input.position) * 3));
  const confidence = input.boardTrust * .55 + winRate * 25 + positionEffect + 15
    - Math.max(0, input.clubReputation - record.reputation - 10) * .35;
  return confidence + input.roll * 8 >= 57
    ? { decision: "Renew", reason: "Board satisfied with results and progress" }
    : { decision: "Expire", reason: "Board declines renewal after reviewing results and expectations" };
}

export function renewAIManagerContract(record: AIManagerCareer, season: number, wage: number): AIManagerCareer {
  const next = structuredClone(record);
  const spell = next.spells.findLast(item => item.endSeason === null);
  if (next.status !== "Employed" || !spell) return record;
  spell.contractEndSeason = season + 3;
  spell.weeklyWage = wage;
  return next;
}

export function aiVacancySearchReady(clubId: string, season: number, matches: number) {
  let hash = 2166136261;
  for (const ch of clubId + ":manager-search:" + season) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619);
  return matches >= 2 + ((hash >>> 0) % 4);
}
