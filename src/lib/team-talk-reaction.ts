import type { Career, TeamTalkPhase } from "./game";

export type TalkEffect = "calm" | "encourage" | "demand" | "focus" | "praise";
export function assessTeamTalk(career: Career, effect: TalkEffect, phase: TeamTalkPhase, score?: { for: number; against: number }) {
  const squad = career.players.filter(p => p.clubId === career.clubId && !p.retired && p.age >= 16 && (!p.squadLevel || p.squadLevel === "First team"));
  const mean = (v: number[]) => v.length ? v.reduce((a,b) => a+b, 0) / v.length : 50;
  const bound = (v: number) => Math.max(0, Math.min(100, Math.round(v)));
  const morale = mean(squad.map(p => p.morale));
  const trust = mean(squad.map(p => p.managerRapport ?? 58));
  const professionalism = mean(squad.map(p => p.professionalism ?? 60));
  const margin = score ? Math.max(-3, Math.min(3, score.for - score.against)) : 0;
  const contextual = phase === "pre-match" ? 0 : effect === "demand" ? -margin * -5 - (margin < 0 ? 5 : 0)
    : effect === "praise" ? margin * 5 : effect === "encourage" ? Math.max(0, -margin) * 4 : 0;
  const effectValues: Record<TalkEffect, number[]> = {
    calm: [5, 0, 5, 5, 1], encourage: [9, 4, 2, 3, 5], demand: [-3, 8, -4, 2, 1],
    focus: [2, 7, 3, 8, 1], praise: [8, 1, 5, 0, 5],
  };
  const e = effectValues[effect];
  const topics = [
    { label: "Confidence", value: bound(morale + e[0] + contextual) },
    { label: "Motivation", value: bound((morale + professionalism) / 2 + e[1] + contextual) },
    { label: "Manager trust", value: bound(trust + e[2] + contextual / 2) },
    { label: "Tactical focus", value: bound(professionalism + e[3]) },
    { label: "Team spirit", value: bound((morale + trust) / 2 + e[4]) },
  ];
  const overall = bound(mean(topics.map(t => t.value)));
  return { topics, overall, verdict: overall >= 75 ? "Positive" : overall >= 55 ? "Mixed" : "Negative" };
}
