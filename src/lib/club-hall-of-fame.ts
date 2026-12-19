export type HallOfFameAchievement = { season: number; kind: "Title" | "Cup" | "Promotion" | "Derby" | "Service" | "Goals" | "Loyalty" | "Turnaround"; detail: string };
export type HallOfFameEntry = {
  clubId: string; personId: string; name: string; type: "Player" | "Manager";
  inductedSeason: number; score: number; appearances?: number; achievements: HallOfFameAchievement[];
};

export type HallCandidate = {
  clubId: string; personId: string; name: string; type: "Player" | "Manager";
  appearances: number; goals: number; seasons: number;
  seasonsRecorded?: number[];
  achievements: HallOfFameAchievement[];
};

export type ClubTribute = { id: string; clubId: string; playerId: string; playerName: string; season: number;
  kind: "Retirement ceremony" | "Commemorative shirt" | "Supporter tribute" | "Testimonial match" | "Stand naming";
  cost: number; date: string; stand?: "north" | "south" | "east" | "west"; fixtureId?: string };

export function qualifiesForTribute(appearances: number, seasons: number, retired: boolean, kind: ClubTribute["kind"]) {
  if (appearances < 100 && seasons < 5) return false;
  if (kind === "Retirement ceremony") return retired;
  if (kind === "Stand naming") return retired && (appearances >= 150 || seasons >= 8);
  return true;
}

export function tributeCost(kind: ClubTribute["kind"]) {
  return { "Retirement ceremony": 12000, "Commemorative shirt": 4500, "Supporter tribute": 2500,
    "Testimonial match": 25000, "Stand naming": 18000 }[kind];
}

export function mergeHallEvidence(previous: readonly HallCandidate[], current: readonly HallCandidate[]): HallCandidate[] {
  const records = new Map(previous.map(item => [`${item.clubId}:${item.type}:${item.personId}`, { ...item, achievements: [...item.achievements] }]));
  for (const item of current) {
    const key = `${item.clubId}:${item.type}:${item.personId}`;
    const old = records.get(key);
    const achievements = new Map([...(old?.achievements ?? []), ...item.achievements].map(a => [`${a.season}:${a.kind}:${a.detail}`, a]));
    const seasonsRecorded = [...new Set([...(old?.seasonsRecorded ?? []), ...(item.seasonsRecorded ?? [])])].sort((a, b) => a - b);
    records.set(key, { ...item, appearances: Math.max(old?.appearances ?? 0, item.appearances), goals: Math.max(old?.goals ?? 0, item.goals),
      seasons: Math.max(old?.seasons ?? 0, item.seasons, seasonsRecorded.length), seasonsRecorded, achievements: [...achievements.values()] });
  }
  return [...records.values()];
}

/** Inductions are permanent. Evidence can grow, and replaying a rollover is safe. */
export function updateClubHallOfFame(previous: readonly HallOfFameEntry[], candidates: readonly HallCandidate[], season: number): HallOfFameEntry[] {
  const entries = new Map(previous.map(entry => [`${entry.clubId}:${entry.type}:${entry.personId}`, { ...entry, achievements: [...entry.achievements] }]));
  for (const candidate of candidates) {
    const key = `${candidate.clubId}:${candidate.type}:${candidate.personId}`;
    const achievements = [...new Map(candidate.achievements.map(item =>
      [`${item.kind}:${item.season}:${item.detail}`, item])).values()];
    if (candidate.appearances >= 150) achievements.push({ season, kind: "Service", detail: `${candidate.appearances} appearances` });
    if (candidate.goals >= 75) achievements.push({ season, kind: "Goals", detail: `${candidate.goals} goals` });
    if (candidate.seasons >= 8) achievements.push({ season, kind: "Loyalty", detail: `${candidate.seasons} seasons of service` });
    const kinds = new Set(achievements.map(item => item.kind));
    const titles = achievements.filter(item => item.kind === "Title" || item.kind === "Cup").length;
    const derbies = achievements.filter(item => item.kind === "Derby").length;
    const promotions = achievements.filter(item => item.kind === "Promotion").length;
    const score = Math.min(30, candidate.appearances / 10) + Math.min(20, candidate.goals / 5)
      + Math.min(20, candidate.seasons * 2) + titles * 12 + promotions * 12 + Math.min(15, derbies * 3)
      + (kinds.has("Turnaround") ? 10 : 0);
    const existing = entries.get(key);
    if (!existing && score < 45) continue;
    const combined = new Map<string, HallOfFameAchievement>();
    for (const item of [...(existing?.achievements ?? []), ...achievements]) {
      const aggregate = ["Service", "Goals", "Loyalty"].includes(item.kind);
      const id = aggregate ? item.kind : `${item.kind}:${item.season}:${item.detail}`;
      const prior = combined.get(id);
      if (!prior || item.season >= prior.season) combined.set(id, item);
    }
    entries.set(key, { clubId: candidate.clubId, personId: candidate.personId, name: candidate.name, type: candidate.type,
      inductedSeason: existing?.inductedSeason ?? season, score: Math.max(existing?.score ?? 0, Math.round(score)), appearances: Math.max(existing?.appearances ?? 0, candidate.appearances),
      achievements: [...combined.values()].sort((a, b) => b.season - a.season || a.kind.localeCompare(b.kind)) });
  }
  return [...entries.values()].sort((a, b) => a.clubId.localeCompare(b.clubId) || b.score - a.score || a.name.localeCompare(b.name));
}
