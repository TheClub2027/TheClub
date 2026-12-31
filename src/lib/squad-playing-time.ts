import type { ContractSquadRole, Fixture, Player } from "./game";

export const PLAYING_TIME_TARGETS: Record<ContractSquadRole, number> = {
  Prospect: .15, Rotation: .4, "First team": .6, Important: .75, Star: .85,
};

export type PlayingTimeReview = {
  matches: number; starts: number; substituteAppearances: number; minutes: number;
  share: number; target: number; role: ContractSquadRole; status: "Insufficient evidence" | "On track" | "Below expectation";
};

/** Only fixtures with a recorded eligible squad establish a fair opportunity.
 * Older saves without that evidence are excluded from the denominator. */
export function reviewPlayingTime(
  player: Pick<Player, "id" | "contractRole">, clubId: string, fixtures: readonly Fixture[], since?: string,
): PlayingTimeReview {
  return reviewSquadPlayingTime([player], clubId, fixtures, new Map(since ? [[player.id, since]] : [])).get(player.id)!;
}

/** Sort and inspect each fixture once for the whole squad. The caller supplies
 * resolved contract roles and any dates on which expectations restarted. */
export function reviewSquadPlayingTime(
  players: readonly Pick<Player, "id" | "contractRole">[], clubId: string, fixtures: readonly Fixture[], since: ReadonlyMap<string, string> = new Map(),
): Map<string, PlayingTimeReview> {
  const records = new Map(players.map(p => [p.id, { role: p.contractRole ?? "Rotation", matches: 0, starts: 0, substituteAppearances: 0, minutes: 0 }]));
  if (!records.size) return new Map();
  let outstanding = records.size;
  const recent = fixtures.filter(f => f.played && f.competition !== "friendly" && (f.homeClubId === clubId || f.awayClubId === clubId))
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  for (const fixture of recent) {
    if (!outstanding) break;
    const starters = fixture.homeClubId === clubId ? fixture.homeStartingPlayerIds : fixture.awayStartingPlayerIds;
    const eligible = fixture.selectionEligiblePlayerIdsByClub?.[clubId];
    if (!starters || !eligible) continue;
    const candidates = [...new Set(eligible)].filter(id => {
      const record = records.get(id);
      return record && record.matches < 6 && fixture.date >= (since.get(id) ?? "");
    });
    if (!candidates.length) continue;
    const started = new Set(starters);
    const entered = new Map<string, number>(), exited = new Map<string, number>();
    for (const event of fixture.events ?? []) {
      if (event.clubId !== clubId) continue;
      const minute = Math.max(0, Math.min(90, event.minute));
      if (event.type === "substitution") {
        if (event.playerId) entered.set(event.playerId, Math.min(entered.get(event.playerId) ?? 90, minute));
        if (event.playerOffId) exited.set(event.playerOffId, Math.min(exited.get(event.playerOffId) ?? 90, minute));
      } else if (event.type === "red-card" && event.playerId) {
        exited.set(event.playerId, Math.min(exited.get(event.playerId) ?? 90, minute));
      }
    }
    for (const id of candidates) {
      const record = records.get(id)!;
      record.matches++;
      if (record.matches === 6) outstanding--;
      if (started.has(id)) record.starts++;
      else if (entered.has(id)) record.substituteAppearances++;
      const from = started.has(id) ? 0 : entered.get(id) ?? 90;
      record.minutes += Math.max(0, (exited.get(id) ?? 90) - from);
    }
  }
  return new Map([...records].map(([id, record]) => {
    const target = PLAYING_TIME_TARGETS[record.role];
    const share = record.matches ? record.minutes / (record.matches * 90) : 0;
    const status: PlayingTimeReview["status"] = record.matches < 3 ? "Insufficient evidence" : share + .1 < target ? "Below expectation" : "On track";
    return [id, { ...record, target, share, status }];
  }));
}
