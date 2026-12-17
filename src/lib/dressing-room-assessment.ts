import type { Career } from "./game";

export function assessDressingRoom(career: Career) {
  const players = career.players.filter(p => p.clubId === career.clubId && !p.retired && p.age >= 16 && (!p.squadLevel || p.squadLevel === "First team"));
  const mean = (values: number[]) => values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : 0;
  const ids = new Set(players.map(p => p.id));
  const links = (career.playerRelationships ?? []).filter(r => ids.has(r.playerId) && ids.has(r.linkedPlayerId));
  const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
  const morale = mean(players.map(p => p.morale));
  const rivalry = links.filter(r => r.type === "Rival");
  const positive = links.filter(r => r.type !== "Rival");
  const cohesion = players.length ? clamp(55 + (positive.length ? mean(positive.map(r => r.strength)) / 3 : 0) - Math.min(25, rivalry.length * 3)) : 0;
  const unhappy = players.filter(p => p.morale < 45).length;
  return [
    { label: "Squad morale", value: morale, detail: "Average player morale" },
    { label: "Team cohesion", value: clamp(cohesion), detail: "Friendships, mentoring and rivalries" },
    { label: "Manager trust", value: mean(players.map(p => p.managerRapport ?? 58)), detail: "Player relationships with the manager" },
    { label: "Leadership", value: mean(players.map(p => p.leadership ?? 50)), detail: "Leadership across the first team" },
    { label: "Professional standards", value: mean(players.map(p => p.professionalism ?? 60)), detail: "Squad professionalism" },
    { label: "Mood stability", value: players.length ? clamp(100 - unhappy / players.length * 100) : 0, detail: `${unhappy} players with low morale` },
    { label: "Match readiness", value: mean(players.map(p => p.condition ?? 100)), detail: "Average physical condition" },
    { label: "Availability", value: players.length ? clamp(players.filter(p => !(p.injuryWeeksRemaining ?? 0)).length / players.length * 100) : 0, detail: "Players currently free of injury" },
  ];
}
