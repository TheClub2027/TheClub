import type { Career } from "./game";
import { getPlayerDetailedPositions } from "./game";
import { conversationFollowUp } from "./conversation-analysis";
import { assessTransferReinvestment } from "./football-consequences";
import { listingConcernOpen, playerDialogueReply } from "./player-dialogue";
import { generatePersonalityTraits } from "./player-personality";
import { journalistById, type MediaPersonality } from "./media-personalities";

export type SaleConversationFact = { player: string; destination: string; fee: number; arrivals: string[]; verdict: string };
export type PlayerConversationFact = { name: string; position: string; morale: number; selected: boolean; injured: boolean; contractYears: number;
  personality?: string; ambition?: number; temperament?: number; loyalty?: number; listingConcern?: boolean };
export type BoardConversationFact = { club: string; objective: string; budget: number | null; priorities: string[] };
export type MediaConversationFact = { name: string; outlet: string; personality: MediaPersonality; trust: number; previousStatement: string; commitments: string[] };
export type ConversationFacts = { club: string; formation: string; style: string; subject: string; recent: string[]; transfers: string[]; objective: string; sale?: SaleConversationFact; player?: PlayerConversationFact; board?: BoardConversationFact; media?: MediaConversationFact };

/** Only fictional game facts are sent to the conversation service. */
export function conversationFacts(career: Career, subject = "", playerId?: string, journalistId?: string): ConversationFacts {
  const club = career.clubs.find(c => c.id === career.clubId);
  const names = new Map(career.clubs.map(c => [c.id, c.name]));
  const fixtures = [...career.fixtures, ...(career.domesticCupFixtures ?? []), ...(career.continentalFixtures ?? [])]
    .filter(f => f.played && f.homeGoals !== null && f.awayGoals !== null && [f.homeClubId, f.awayClubId].includes(career.clubId))
    .sort((a,b) => b.date.localeCompare(a.date)).slice(0,5);
  const story = (career.transferStories ?? []).filter(s => s.clubId === career.clubId && s.season === career.season)
    .findLast(s => subject.toLowerCase().includes(s.playerName.toLowerCase()))
    ?? (subject === "" || /transfer|sale|recruit/i.test(subject) ? (career.transferStories ?? []).filter(s => s.clubId === career.clubId && s.season === career.season).at(-1) : undefined);
  const reinvestment = story ? assessTransferReinvestment(story, career, getPlayerDetailedPositions) : undefined;
  const player = playerId ? career.players.find(p => p.id === playerId && p.clubId === career.clubId) : undefined;
  const traits = player ? player.personalityTraits ?? generatePersonalityTraits(player.id, player.personality, player.professionalism, player.leadership) : undefined;
  const target = career.pendingJobInterview?.status === "in-progress" ? career.clubs.find(c => c.id === career.pendingJobInterview?.clubId) : undefined;
  const board = target ? { club: target.name, objective: target.ambition ?? `Top ${target.targetPosition}`, budget: target.transferBudget,
    priorities: [target.dna?.preferredManager, target.dna?.spendingPolicy].filter((v): v is NonNullable<typeof v> => Boolean(v)) } : undefined;
  const journalist = journalistById(journalistId);
  const relationship = journalist && career.mediaRelationships?.[`${career.clubId}:${journalist.id}`];
  const media: MediaConversationFact | undefined = journalist ? { name: journalist.name, outlet: journalist.outlet,
    personality: journalist.personality, trust: relationship?.trust ?? 50, previousStatement: relationship?.lastStatement ?? "",
    commitments: (relationship?.commitments ?? []).filter(c => !c.reviewed).slice(-5).map(c => c.topic) } : undefined;
  return { club: club?.name ?? "Club", formation: career.formation, style: career.style, subject,
    ...(board ? { board } : {}),
    ...(media ? { media } : {}),
    ...(player ? { player: { name: player.name, position: player.position, morale: player.morale, selected: career.lineup.includes(player.id),
      injured: Boolean(player.injuryWeeksRemaining), contractYears: player.contractYears, personality: player.personality,
      ambition: traits?.ambition, temperament: traits?.temperament, loyalty: traits?.loyalty,
      listingConcern: listingConcernOpen((career.relationshipMemory ?? []).filter(e => e.subjectType === "Player" && e.subjectId === player.id && e.manager === career.manager)) } } : {}),
    ...(story && reinvestment ? { sale: { player: story.playerName, destination: story.destination, fee: story.fee,
      arrivals: reinvestment.arrivals.slice(-5).map(t => t.playerName), verdict: reinvestment.verdict } } : {}),
    objective: club?.ambition ?? `Top ${club?.targetPosition ?? "—"}`,
    recent: fixtures.map(f => {
      const home = f.homeClubId === career.clubId, stats = f.stats && (home ? f.stats.home : f.stats.away);
      const opponent = names.get(home ? f.awayClubId : f.homeClubId) ?? "opposition";
      const plan = (home ? f.homeTacticalSnapshot : f.awayTacticalSnapshot)?.tacticalPhasePlan;
      return `${f.date}: ${home ? f.homeGoals : f.awayGoals}–${home ? f.awayGoals : f.homeGoals} vs ${opponent}${stats ? `, ${Math.round(stats.possession)}% possession, ${stats.expectedGoals.toFixed(1)} xG` : ""}${plan ? `, ${plan.onBall}` : ""}`;
    }),
    transfers: (career.transferHistory ?? []).filter(t => t.season === career.season && (t.fromClubId === career.clubId || t.toClubId === career.clubId))
      .slice(-5).map(t => `${t.playerName} ${t.fromClubId === career.clubId ? "to " + t.toClubName : "from " + t.fromClubName} (£${t.fee.toLocaleString("en-GB")})`) };
}

export function sanitizeConversationFacts(value: unknown): ConversationFacts | undefined {
  if (!value || typeof value !== "object") return undefined;
  const v = value as Record<string, unknown>;
  const str = (x: unknown) => typeof x === "string" ? x.slice(0, 180) : "";
  const list = (x: unknown) => Array.isArray(x) ? x.slice(0,5).map(str).filter(Boolean) : [];
  const rawSale = v.sale && typeof v.sale === "object" ? v.sale as Record<string, unknown> : undefined;
  const sale = rawSale && str(rawSale.player) && typeof rawSale.fee === "number" && Number.isFinite(rawSale.fee) && rawSale.fee >= 0
    ? { player: str(rawSale.player), destination: str(rawSale.destination), fee: Math.min(rawSale.fee, 1e12), arrivals: list(rawSale.arrivals), verdict: str(rawSale.verdict) } : undefined;
  const rawPlayer = v.player && typeof v.player === "object" ? v.player as Record<string, unknown> : undefined;
  const number = (x: unknown, max: number) => typeof x === "number" && Number.isFinite(x) ? Math.max(0, Math.min(max, x)) : 0;
  const player = rawPlayer && str(rawPlayer.name) ? { name: str(rawPlayer.name), position: str(rawPlayer.position), morale: number(rawPlayer.morale, 100),
    selected: rawPlayer.selected === true, injured: rawPlayer.injured === true, contractYears: number(rawPlayer.contractYears, 20),
    personality: str(rawPlayer.personality), ambition: number(rawPlayer.ambition, 100), temperament: number(rawPlayer.temperament, 100),
    loyalty: number(rawPlayer.loyalty, 100), listingConcern: rawPlayer.listingConcern === true } : undefined;
  const rawBoard = v.board && typeof v.board === "object" ? v.board as Record<string, unknown> : undefined;
  const board = rawBoard && str(rawBoard.club) ? { club: str(rawBoard.club), objective: str(rawBoard.objective),
    budget: typeof rawBoard.budget === "number" && Number.isFinite(rawBoard.budget) ? Math.max(0, Math.min(1e12, rawBoard.budget)) : null,
    priorities: list(rawBoard.priorities) } : undefined;
  const rawMedia = v.media && typeof v.media === "object" ? v.media as Record<string, unknown> : undefined;
  const personalities: MediaPersonality[] = ["Supportive", "Measured", "Investigative", "Critical", "Sensationalist"];
  const personality = personalities.find(p => p === rawMedia?.personality);
  const media: MediaConversationFact | undefined = rawMedia && str(rawMedia.name) && personality ? {
    name: str(rawMedia.name), outlet: str(rawMedia.outlet), personality, trust: number(rawMedia.trust, 100),
    previousStatement: str(rawMedia.previousStatement), commitments: list(rawMedia.commitments).filter(c => ["possession", "pressing", "youth"].includes(c)),
  } : undefined;
  return { club: str(v.club), formation: str(v.formation), style: str(v.style), subject: str(v.subject),
    objective: str(v.objective), recent: list(v.recent), transfers: list(v.transfers), ...(sale ? { sale } : {}), ...(player ? { player } : {}), ...(board ? { board } : {}), ...(media ? { media } : {}) };
}

export function groundedFollowUp(text: string, question: string, facts?: ConversationFacts, history: readonly { question: string; answer: string }[] = [], context?: string) {
  const fallback = conversationFollowUp(text, "What specific action will you take next?");
  const unused = (questions: string[]) => questions.map(q => q.slice(0, 180))
    .find(q => !history.some(h => h.question.trim() === q));
  if (context === "job") {
    if (/language has attracted/i.test(fallback)) return "How would you communicate that position professionally to the board?";
    const reply = /budget|wage|financ|cost/i.test(text) ? `How would you measure financial progress${facts?.board?.club ? ` at ${facts.board.club}` : ""} without weakening the squad?`.slice(0,180)
      : /tactic|shape|press|formation|system/i.test(text) ? "What would make you change that tactical plan after taking the job?"
      : /youth|young|academy|develop/i.test(text) ? "How would you decide when a young player is ready for first-team minutes?"
      : /trust|listen|communicat|player/i.test(text) ? "How would you handle a senior player's disagreement with your selection?"
      : /guarantee|promis|title|promotion/i.test(text) ? "What evidence supports that target given the club's resources?"
      : `What would the board${facts?.board?.club ? ` at ${facts.board.club}` : ""} be able to measure in your first three months?`.slice(0,180);
    return history.some(h => h.question === reply) ? "What would you do if the first review showed the plan was falling short?" : reply;
  }
  if (context === "player" && facts?.player) {
    return playerDialogueReply(text, facts.player, history);
  }
  if (!facts || /language has attracted|share publicly/i.test(fallback)) return fallback;
  if (context === "media" && facts.media) {
    const media = facts.media;
    const candidates: string[] = [];
    if (media.trust < 40 && media.previousStatement) candidates.push("Your previous answers left some uncertainty. What concrete evidence can you share this time?");
    if (media.commitments.length && media.previousStatement) candidates.push(`You previously spoke about ${media.commitments[0]}. How will you show that commitment in the next match?`);
    if (media.personality === "Investigative" || media.personality === "Critical") {
      if (facts.recent.length) candidates.push(`The latest result was ${facts.recent[0].slice(0,85)}. Which decision would you take responsibility for?`);
      candidates.push("What specific evidence would persuade you to change that approach?");
    } else if (media.personality === "Supportive") {
      candidates.push("Which players do you think can build on that, and how will you support them?");
    } else if (media.personality === "Sensationalist") {
      candidates.push("What would you say to supporters who expect an immediate change?");
    } else {
      candidates.push("What will you look for in the next match to judge whether that worked?");
    }
    // Let concrete transfer questions take priority over a general line of questioning.
    if (!facts.sale && !/sell|sold|sale|transfer|recruit/i.test(question + " " + text)) {
      const next = candidates.find(q => !history.some(h => h.question === q));
      if (next) return next.slice(0,180);
    }
  }
  if (facts.sale && /sell|sold|sale|transfer|reinvest|replacement|recruit/i.test(question + " " + text + " " + facts.subject)) {
    const sale = facts.sale;
    const next = sale.arrivals.length
      ? `${sale.arrivals.join(", ").slice(0,65)} arrived after the sale of ${sale.player}. How do they fit your ${facts.style.toLowerCase()} plans?`
      : `You sold ${sale.player} to ${sale.destination} for £${sale.fee.toLocaleString("en-GB")}. How will you replace their contribution?`;
    return unused([next, `What evidence will show that the decision to sell ${sale.player} has benefited the team?`,
      "Which position still needs strengthening after that sale?", "What would make you reconsider your recruitment plan?"])
      ?? "What has changed since your last answer about the sale?";
  }
  if (/sell|sold|sale|transfer|reinvest|replacement/i.test(question + " " + text) && facts.transfers.length)
    return unused([`You have ${facts.transfers.length} recent recorded moves at ${facts.club}. Which change best supports your ${facts.style.toLowerCase()} approach?`,
      "Which remaining squad weakness is your next priority?", "How will you judge the new arrivals' impact?"]) ?? "What has changed in your recruitment assessment?";
  if (/tactic|press|possession|formation|result|match|performance/i.test(question + " " + text) && facts.recent.length)
    return unused([`Your latest result was ${facts.recent[0].slice(0,110)}. What will you change or retain for the next match?`,
      "Which part of the performance most needs work on the training pitch?", "What would persuade you to change the tactical approach?"])
      ?? "What evidence will you look for in the next match?";
  return fallback;
}
