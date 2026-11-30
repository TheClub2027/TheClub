export type NewsEntityPlayer = { id: string; name: string };

type IndexedPlayer = NewsEntityPlayer & { normalizedName: string };
type PlayerNameIndex = { byName: Map<string, IndexedPlayer[]>; maxWords: number };

const playerNameIndexCache = new WeakMap<readonly NewsEntityPlayer[], PlayerNameIndex>();

function normalizeNewsText(value: string) {
  return ` ${value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim().replace(/\s+/g, " ")} `;
}

function getPlayerNameIndex(players: readonly NewsEntityPlayer[]) {
  const cached = playerNameIndexCache.get(players);
  if (cached) return cached;
  const byName = new Map<string, IndexedPlayer[]>();
  let maxWords = 1;
  for (const player of players) {
    const normalizedName = normalizeNewsText(player.name).trim();
    if (!normalizedName) continue;
    const indexedPlayer = { ...player, normalizedName };
    const matches = byName.get(normalizedName) ?? [];
    matches.push(indexedPlayer);
    byName.set(normalizedName, matches);
    maxWords = Math.max(maxWords, normalizedName.split(" ").length);
  }
  const index = { byName, maxWords };
  playerNameIndexCache.set(players, index);
  return index;
}

/** Returns every explicitly linked player and every full player name in a story. */
export function getNewsStoryPlayerIds(
  story: { headline: string; body: string; relatedPlayerIds?: readonly string[] },
  players: readonly NewsEntityPlayer[],
) {
  const storyTokens = normalizeNewsText(`${story.headline} ${story.body}`).trim().split(" ");
  const normalizedStoryText = ` ${storyTokens.join(" ")} `;
  const playerIds = new Set(story.relatedPlayerIds ?? []);
  const index = getPlayerNameIndex(players);
  const mentionedPlayers = new Map<string, IndexedPlayer>();
  for (let start = 0; start < storyTokens.length; start += 1) {
    for (let length = 1; length <= index.maxWords && start + length <= storyTokens.length; length += 1) {
      const name = storyTokens.slice(start, start + length).join(" ");
      const candidates = index.byName.get(name) ?? [];
      if (candidates.length === 1) mentionedPlayers.set(candidates[0].id, candidates[0]);
    }
  }
  const matches = [...mentionedPlayers.values()];
  for (const player of matches) {
    const normalizedName = player.normalizedName;
    const longerMentions = matches.filter((mentioned) => mentioned.normalizedName.startsWith(`${normalizedName} `));
    const nameOccurrences = normalizedStoryText.split(` ${normalizedName} `).length - 1;
    const occurrencesInsideLongerNames = longerMentions.reduce((count, longer) => count + normalizedStoryText.split(` ${longer.normalizedName} `).length - 1, 0);
    if (longerMentions.length && nameOccurrences <= occurrencesInsideLongerNames) continue;
    playerIds.add(player.id);
  }
  return [...playerIds];
}
