import type { Career, NewsItem } from "./game";
import { listWorldPlayersForClub } from "./world-database";

/** Old saves can contain standings stories generated before kickoff. */
export function isUnplayedTableStory(story: { id: string; headline: string; body: string }) {
  return story.id.startsWith("weekly-desk-") && /After 0 of \d+ rounds/i.test(story.body)
    || /\b(?:after|played)\s+0\s+(?:games|matches|rounds)\b/i.test(story.headline + " " + story.body)
      && /\b(?:top|lead|leads|leader|leaders|sit|sits)\b/i.test(story.headline + " " + story.body);
}

/** Keep the opening edition varied while retaining every story in the archive. */
export function balanceNewsEdition<T extends { id: string; relatedClubIds?: string[]; type: string }>(stories: readonly T[]): T[] {
  const remaining = [...new Map(stories.map(story => [story.id, story])).values()];
  const selected: T[] = [];
  const clubCounts = new Map<string, number>();
  const typeCounts = new Map<string, number>();
  while (remaining.length) {
    let best = 0, bestScore = Infinity;
    for (let index = 0; index < remaining.length; index++) {
      const story = remaining[index];
      const score = index + (story.relatedClubIds ?? []).reduce((sum, id) => sum + (clubCounts.get(id) ?? 0) * 12, 0)
        + (typeCounts.get(story.type) ?? 0) * 3;
      if (score < bestScore) { best = index; bestScore = score; }
    }
    const [story] = remaining.splice(best, 1);
    selected.push(story);
    for (const id of story.relatedClubIds ?? []) clubCounts.set(id, (clubCounts.get(id) ?? 0) + 1);
    typeCounts.set(story.type, (typeCounts.get(story.type) ?? 0) + 1);
    // Beyond the front page, keep the original archive order.
    if (selected.length === 24) return [...selected, ...remaining];
  }
  return selected;
}

/** Avoid repeated headlines across sources while keeping distinct events. */
export function distinctHeadlines<T extends { id: string; headline: string; relatedClubIds?: string[]; relatedPlayerIds?: string[] }>(stories: readonly T[]): T[] {
  const used = new Map<string, number>();
  return stories.map(story => {
    const key = story.headline.trim().toLocaleLowerCase().replace(/\s+/g, " ");
    const count = used.get(key) ?? 0;
    used.set(key, count + 1);
    if (!count) return story;
    const angle = ["Analysis", "Further details", "Reaction", "Latest update"][count % 4];
    return { ...story, headline: angle + " · " + story.headline + (count >= 4 ? " (" + (count + 1) + ")" : "") };
  });
}

/** Editorial previews are derived from the current career and clearly labelled. */
export function getRegionalNewsDesk(career: Pick<Career, "clubs" | "fixtures" | "clubId" | "season" | "round">): (NewsItem & { scope: "local" | "national" | "world" })[] {
  const home = career.clubs.find(club => club.id === career.clubId);
  if (!home) return [];
  const fixtures = career.fixtures.filter(f => !f.played && f.date && f.homeClubId !== home.id && f.awayClubId !== home.id)
    .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  const clubs = new Map(career.clubs.map(club => [club.id, club]));
  const used = new Set<string>();
  return (["local", "national", "world"] as const).flatMap(scope => {
    const fixture = fixtures.find(f => {
      const a = clubs.get(f.homeClubId), b = clubs.get(f.awayClubId);
      if (!a || !b || used.has(a.id) || used.has(b.id)) return false;
      return scope === "local" ? a.country === home.country && a.region === home.region
        : scope === "national" ? a.country === home.country && a.region !== home.region
        : a.country !== home.country;
    });
    if (!fixture) return [];
    const a = clubs.get(fixture.homeClubId)!, b = clubs.get(fixture.awayClubId)!;
    used.add(a.id); used.add(b.id);
    return [{ id: `desk-${career.season}-${career.round}-${scope}-${fixture.id}`, scope, date: fixture.date,
      type: "match" as const, source: scope === "local" ? "The Local Touchline" : scope === "national" ? "The National Ledger" : "World Football Desk",
      reliability: 100, relatedClubIds: [a.id, b.id],
      headline: scope === "local" ? `Local spotlight: ${a.name} host ${b.name}` : `${a.name} prepare to face ${b.name}`,
      body: scope === "local"
        ? `The local desk looks ahead to ${a.name} against ${b.name} on ${fixture.date}. ${a.name} will host the fixture at ${a.stadium.name}, with both sides looking for league points.`
        : `${a.name} prepare to host ${b.name} at ${a.stadium.name} on ${fixture.date}. The meeting is on the ${scope} fixture calendar; team news will follow closer to kick-off.` }];
  });
}

export function getMarketNewsDesk(career: Pick<Career, "clubs" | "players" | "season" | "round" | "clubId">, directory: readonly { id: string; name: string; country: string; reputation: number }[] = []): NewsItem[] {
  const clubs = new Map([...directory, ...career.clubs].map(club => [club.id, club]));
  const candidates = career.players.filter(player => player.age >= 18 && !player.retired && player.clubId && clubs.has(player.clubId));
  const seed = career.season * 101 + career.round * 37;
  const activeIds = new Set(career.players.map(player => player.id));
  // Sample the wider database by club so the desk can cover countries outside
  // the managed career's loaded leagues. Existing career records take priority.
  const worldClubs = directory.filter(club => !career.clubs.some(active => active.id === club.id))
    .map(club => ({ club, rank: [...club.id].reduce((n, char) => (Math.imul(n, 31) + char.charCodeAt(0)) >>> 0, seed) }))
    .sort((a, b) => a.rank - b.rank).slice(0, 100);
  const worldCandidates = worldClubs.flatMap(({ club, rank }) => {
    const roster = listWorldPlayersForClub(club.id, "First team", "", 0, 25).players.filter(player => player.age >= 18 && !activeIds.has(player.id));
    const player = roster[rank % Math.max(1, roster.length)];
    return player ? [{ id: player.id, name: player.name, age: player.age, position: player.position, clubId: player.clubId, overall: club.reputation }] : [];
  });
  const ranked = [...candidates, ...worldCandidates].map(player => {
    let hash = seed;
    for (const char of player.id) hash = (Math.imul(hash, 31) + char.charCodeAt(0)) >>> 0;
    return { player, hash };
  }).sort((a, b) => a.hash - b.hash);
  const used = new Set<string>();
  const clubList = [...clubs.values()];
  const byCountry = new Map<string, typeof clubList>();
  for (const club of clubList) {
    const group = byCountry.get(club.country) ?? [];
    group.push(club);
    byCountry.set(club.country, group);
  }
  const stories: NewsItem[] = [];
  // Rotate countries before returning to one market. This keeps a large domestic
  // database from crowding out the international edition.
  const queues = new Map<string, typeof ranked>();
  for (const entry of ranked) {
    const country = clubs.get(entry.player.clubId!)?.country;
    if (!country) continue;
    const queue = queues.get(country) ?? [];
    queue.push(entry); queues.set(country, queue);
  }
  const countries = [...queues.keys()].sort((a, b) => queues.get(a)![0].hash - queues.get(b)![0].hash);
  const diversified: typeof ranked = [];
  for (let index = 0; diversified.length < ranked.length; index++) {
    for (const country of countries) {
      const entry = queues.get(country)![index];
      if (entry) diversified.push(entry);
    }
    if (index > ranked.length) break;
  }
  for (const { player, hash } of diversified) {
    const source = clubs.get(player.clubId!)!;
    if (used.has(source.id) || source.id === career.clubId) continue;
    const local = (byCountry.get(source.country) ?? []).filter(club => club.id !== source.id && !used.has(club.id) && Math.abs(club.reputation - player.overall) < 22);
    const international = clubList.filter(club => club.country !== source.country && !used.has(club.id)
      && club.reputation >= player.overall - 12 && club.reputation <= player.overall + 18);
    const destinations = hash % 4 === 0 && international.length ? international : local;
    if (!destinations.length) continue;
    const destination = destinations[(hash >>> 8) % destinations.length];
    used.add(source.id); used.add(destination.id);
    const emphasis = hash % 3;
    const headlines = [`${destination.name} linked with ${player.name}`, `${player.name} on ${destination.name}'s radar`, `Scouting watch · ${destination.name} track ${source.name} talent`];
    const bodies = [
      `The transfer desk reports that ${destination.name} are monitoring ${source.name}'s ${player.position} ${player.name}. The player is ${player.age}; no formal bid has been confirmed.`,
      `${destination.name} are being linked with ${player.name}, a ${player.age}-year-old ${player.position} at ${source.name}. The report remains unconfirmed and the clubs have not announced a deal.`,
      `Recruitment staff at ${destination.name} are reported to be following ${source.name}'s ${player.position} ${player.name}. Any move would depend on talks with the club and the player's representative.`,
    ];
    stories.push({ id: `market-desk-${career.season}-${career.round}-${player.id}`, date: "Current edition", type: "transfer", editorial: "rumour",
      source: ["Touchline Wire", "The Window Desk", "Matchday Ledger"][hash % 3], reliability: 35 + hash % 40,
      headline: headlines[emphasis],
      body: bodies[emphasis],
      relatedPlayerIds: [player.id], relatedClubIds: [source.id, destination.id] });
    if (stories.length >= 60) break;
  }
  return stories;
}
