import { addRelationshipMemoryEvent, getCalendarDate, getClub, getClubProfessionalStandards, getMatchPreparation, getPlayerLoanMonitoringReport, makeManagerPromise, tacticalPhasePlanForStyle, type Career } from "./game";
import { generatePersonalityTraits } from "./player-personality";
import { getAnalyticsFixtures, analyseFixture } from "./analytics-centre";
import { assessDressingRoom } from "./dressing-room-assessment";

export type ManagementConversation = {
  id: string; clubId: string; manager: string; playerId: string; date: string;
  topic: ConversationTopic; response: ConversationResponse; reaction: string; rapportChange: number;
};
export type ConversationTopic = "Playing time" | "Form" | "Development" | "Leadership" | "Personal support";
export type ConversationResponse = "Encourage" | "Set expectations" | "Listen and support" | "Promise starts";
export type ManagerPhilosophy = {
  clubId: string; manager: string; identity: "Possession" | "High press" | "Counter attack" | "Balanced";
  pathway: "Youth first" | "Balanced pathway" | "Experienced core"; recruitment: "Develop talent" | "Ready-made players" | "Balanced recruitment";
};
export const CONVERSATION_TOPICS: ConversationTopic[] = ["Playing time", "Form", "Development", "Leadership", "Personal support"];
export const CONVERSATION_RESPONSES: ConversationResponse[] = ["Encourage", "Set expectations", "Listen and support", "Promise starts"];

export function getConversationContext(career: Career, playerId: string) {
  const player = career.players.find(p => p.id === playerId && p.clubId === career.clubId && !p.retired && p.age >= 16);
  if (!player) return null;
  const traits = player.personalityTraits ?? generatePersonalityTraits(player.id, player.personality, player.professionalism, player.leadership);
  const history = (career.managementConversations ?? []).filter(c => c.clubId === career.clubId && c.manager === career.manager && c.playerId === playerId).slice().reverse();
  const promise = (career.managerPromises ?? []).find(p => p.kind === "Regular starts" && p.playerId === playerId && p.status === "Active");
  const recent = history[0];
  const day = getCalendarDate(career);
  const cooldown = recent && (Date.parse(day) - Date.parse(recent.date)) < 3 * 86400000;
  return { player, traits, history, promise: promise ?? null, cooldown: Boolean(cooldown) };
}

/** Private conversations affect existing morale and rapport, with a cooldown to prevent farming. */
export function holdManagementConversation(career: Career, playerId: string, topic: ConversationTopic, response: ConversationResponse): Career {
  if (career.unemployed || career.ownershipCareer || career.activeMatch || !CONVERSATION_TOPICS.includes(topic) || !CONVERSATION_RESPONSES.includes(response)) return career;
  const context = getConversationContext(career, playerId);
  if (!context || context.cooldown || response === "Promise starts" && (topic !== "Playing time" || context.promise)) return career;
  let next = response === "Promise starts" ? makeManagerPromise(career, "Regular starts", playerId) : career;
  if (response === "Promise starts" && next === career) return career;
  next = structuredClone(next);
  const player = next.players.find(p => p.id === playerId)!;
  const { traits } = context;
  const preference = response === "Listen and support" && topic === "Personal support"
    || response === "Encourage" && (topic === "Form" || topic === "Development")
    || response === "Set expectations" && (topic === "Leadership" || topic === "Development");
  const delta = response === "Listen and support" ? 2 + Number(topic === "Personal support") * 2
    : response === "Encourage" ? 1 + Number(traits.confidence < 65) + Number(preference)
    : response === "Promise starts" ? 2 : traits.temperament < 55 ? -3 : 1 + Number(preference);
  const morale = response === "Set expectations" && traits.temperament < 55 ? -2 : delta > 0 ? Math.min(3, delta) : 0;
  player.managerRapport = Math.max(0, Math.min(100, (player.managerRapport ?? 58) + delta));
  player.morale = Math.max(0, Math.min(100, player.morale + morale));
  const reaction = delta < 0 ? "The player was disappointed by the approach."
    : preference ? "The player appreciated this approach to the discussion."
    : response === "Promise starts" ? "The player accepted the starts commitment."
    : "The player responded positively to the conversation.";
  next.managementConversations ??= [];
  const id = `${next.id}:conversation:${next.relationshipMemorySequence ?? 0}:${next.managementConversations.length}`;
  next.managementConversations.push({ id, clubId: next.clubId, manager: next.manager, playerId, date: getCalendarDate(next), topic, response, reaction, rapportChange: delta });
  next.managementConversations = next.managementConversations.slice(-300);
  addRelationshipMemoryEvent(next, { subjectType: "Player", subjectId: playerId, subjectName: player.name, interaction: "Welfare",
    outcome: delta >= 0 ? "Supported" : "Disappointed", trustDelta: delta, detail: `${topic}: ${response}. ${reaction}` });
  return next;
}

export function saveManagerPhilosophy(career: Career, philosophy: Omit<ManagerPhilosophy, "clubId" | "manager">): Career {
  if (career.unemployed || career.ownershipCareer) return career;
  return { ...career, managerPhilosophy: { ...philosophy, clubId: career.clubId, manager: career.manager } };
}

/** Applying an identity is an explicit choice; individual instructions remain editable. */
export function applyManagerPhilosophy(career: Career): Career {
  const philosophy = career.managerPhilosophy;
  if (!philosophy || philosophy.clubId !== career.clubId || philosophy.manager !== career.manager
    || philosophy.identity === "Balanced" || career.activeMatch || career.unemployed || career.ownershipCareer) return career;
  const style = philosophy.identity;
  const settings = style === "High press" ? [78, 68, 62, 50] : style === "Counter attack" ? [38, 34, 70, 58] : [50, 48, 42, 50];
  return { ...career, style, tacticalPhasePlan: tacticalPhasePlanForStyle(style), pressingIntensity: settings[0],
    defensiveLine: settings[1], passingTempo: settings[2], attackingWidth: settings[3], activeTacticalSystemId: null,
    tacticalFamiliarity: Math.max(0, (career.tacticalFamiliarity ?? 55) - (career.style === style ? 2 : 5)) };
}

export function getOppositionDesk(career: Career) {
  const preparation = getMatchPreparation(career);
  if (!preparation) return null;
  return { ...preparation, reportAvailable: Boolean(preparation.report) };
}

export function getLoanDesk(career: Career) {
  return (career.playerLoans ?? []).filter(l => l.status === "Active" && l.parentClubId === career.clubId)
    .map(loan => ({ loan, report: getPlayerLoanMonitoringReport(career, loan) }));
}

/** Each recommendation cites a current signal. No staff opinion changes the save automatically. */
export function getStaffMeeting(career: Career) {
  const club = getClub(career);
  const staff = club.staff ?? [];
  const squad = career.players.filter(p => p.clubId === club.id && !p.retired && (!p.squadLevel || p.squadLevel === "First team"));
  const tired = squad.filter(p => (p.condition ?? 100) < 75).length;
  const lowMorale = squad.filter(p => p.morale < 50).length;
  const loans = getLoanDesk(career).filter(l => l.report?.status === "review").length;
  const standards = getClubProfessionalStandards(career);
  const philosophy = career.managerPhilosophy?.clubId === club.id && career.managerPhilosophy.manager === career.manager ? career.managerPhilosophy : null;
  const priorities = philosophy ? ` Philosophy: ${philosophy.pathway}; ${philosophy.recruitment.toLowerCase()}.` : "";
  const roles = [
    { role: "Assistant Manager", title: "Squad Selection", detail: `${lowMorale} senior players have morale below 50. Review selection and individual conversations.`, route: "squad" },
    { role: "Fitness Coach", title: "Workload", detail: `${tired} senior players are below 75 condition. Review recovery and training focus.`, route: "training" },
    { role: "Head Physio", title: "Availability", detail: `${squad.filter(p => (p.injuryWeeksRemaining ?? 0) > 0).length} senior players are injured. Review rehabilitation plans.`, route: "medical" },
    { role: "Head Scout", title: "Loan Review", detail: `${loans} outgoing loans need review against their agreed plans.${priorities}`, route: "transfers" },
    { role: "Academy Director", title: "Youth Pathway", detail: `Academy level ${club.academyLevel}/20. Review youth readiness alongside coaching quality (${Math.round(standards.coachingQuality)}/100).${priorities}`, route: "academy" },
  ] as const;
  return roles.map(r => ({ ...r, adviser: staff.filter(s => s.role === r.role).sort((a,b) => b.ability-a.ability)[0]?.name ?? r.role }));
}

export function getMatchDebrief(career: Career) {
  const fixture = getAnalyticsFixtures(career).find(f => f.events?.length);
  if (!fixture) return null;
  const analysis = analyseFixture(fixture, career.clubId);
  const home = fixture.homeClubId === career.clubId;
  const opponent = getClub(career, home ? fixture.awayClubId : fixture.homeClubId);
  const score = `${home ? fixture.homeGoals : fixture.awayGoals}–${home ? fixture.awayGoals : fixture.homeGoals}`;
  const own = analysis.summary, other = analysis.opposition;
  const recommendations = [
    own.expectedGoals < other.expectedGoals ? "Review chance creation and the defensive spaces exposed." : "Review the patterns that created your higher expected goals.",
    own.passAccuracy !== null && own.passAccuracy < 70 ? "Consider passing options and build-up work in training." : "Review passing patterns before changing your build-up.",
  ];
  const events = fixture.events ?? [];
  const substitutions = events.filter(e => e.type === "substitution" && e.clubId === career.clubId).map(sub => {
    const laterShots = events.filter(e => e.type === "shot" && e.clubId === career.clubId && e.minute > sub.minute);
    const involvement = events.filter(e => e.clubId === career.clubId && e.playerId === sub.playerId && e.minute > sub.minute && ["pass", "carry", "shot", "goal"].includes(e.type)).length;
    return { ...sub, laterShots: laterShots.length, involvement };
  });
  return { fixture, opponent: opponent.name, score, own, other, confidence: analysis.confidence, recommendations, substitutions,
    dressingRoom: assessDressingRoom(career) };
}
