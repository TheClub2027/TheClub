import type { Player, PlayerAttributeKey, Position } from "./game";

export type SquadQualityReport = {
  rating: number;
  startingXI: number;
  depth: number;
  availability: number;
  availablePlayers: number;
  assessedPlayers: number;
  registeredPlayers: number;
};

export const POSITION_WEIGHTS: Record<Position, ReadonlyArray<readonly [PlayerAttributeKey, number]>> = {
  GK: [["handling", .16], ["reactions", .15], ["positioning", .13], ["kicking", .10], ["jumping", .08], ["commandOfArea", .10], ["shotStopping", .14], ["reflexes", .10], ["communication", .04]],
  DEF: [["defending", 0.24], ["tackling", 0.2], ["positioning", 0.18], ["physical", 0.14], ["strength", 0.13], ["pace", 0.11]],
  MID: [["passing", 0.2], ["vision", 0.18], ["dribbling", 0.15], ["stamina", 0.15], ["reactions", 0.12], ["shooting", 0.1], ["defending", 0.1]],
  FWD: [["finishing", 0.25], ["shooting", 0.2], ["pace", 0.16], ["dribbling", 0.15], ["reactions", 0.12], ["physical", 0.12]],
};

export function playerFootballQuality(player: Pick<Player, "overall" | "position" | "attributes">) {
  const attributes = player.attributes;
  const weights = POSITION_WEIGHTS[player.position];
  const attributeScore = attributes
    ? weights.reduce((sum, [key, weight]) => sum + Math.max(0, Math.min(100, (attributes[key] ?? (key === "kicking" ? attributes.passing : key === "jumping" ? attributes.physical : key === "communication" || key === "commandOfArea" ? attributes.positioning : attributes.reactions)))) * weight, 0)
    : player.overall;
  return Math.max(0, Math.min(100, Math.round(player.position === "GK" && attributes ? attributeScore : player.overall * 0.65 + attributeScore * 0.35)));
}

function isAvailable(player: Player) {
  return (player.injuryWeeksRemaining ?? 0) === 0 && (player.suspensionMatchesRemaining ?? 0) === 0;
}

/**
 * A manager-facing squad index. It uses player ability, the strongest seven
 * reserve options, and match availability; morale, fitness, tactics and
 * familiarity are intentionally measured elsewhere.
 */
export function calculateSquadQuality(players: readonly Player[], selectedIds: readonly string[] = []): SquadQualityReport {
  const registered = players.filter((player) => player.age >= 16 && !player.retired);
  if (registered.length === 0) return { rating: 0, startingXI: 0, depth: 0, availability: 0, availablePlayers: 0, assessedPlayers: 0, registeredPlayers: 0 };

  const eligibleById = new Map(registered.map((player) => [player.id, player]));
  const selected: Player[] = [];
  const selectedSet = new Set<string>();
  for (const id of selectedIds) {
    const player = eligibleById.get(id);
    if (player && !selectedSet.has(id) && selected.length < 11) {
      selected.push(player);
      selectedSet.add(id);
    }
  }

  const ranked = [...registered].sort((first, second) => playerFootballQuality(second) - playerFootballQuality(first) || first.id.localeCompare(second.id));
  for (const player of ranked) {
    if (selected.length === 11) break;
    if (!selectedSet.has(player.id)) {
      selected.push(player);
      selectedSet.add(player.id);
    }
  }

  const reserves = ranked.filter((player) => !selectedSet.has(player.id)).slice(0, 7);
  const topEighteen = [...selected, ...reserves];
  const startingXI = Math.round(selected.reduce((sum, player) => sum + playerFootballQuality(player), 0) / Math.max(1, selected.length));
  const depth = reserves.length
    ? Math.round(reserves.reduce((sum, player) => sum + playerFootballQuality(player), 0) / reserves.length)
    : 0;
  const availablePlayers = topEighteen.filter(isAvailable).length;
  const availability = Math.round(availablePlayers / Math.max(1, topEighteen.length) * 100);
  const rating = Math.round(startingXI * 0.72 + depth * 0.18 + availability * 0.1);

  return { rating, startingXI, depth, availability, availablePlayers, assessedPlayers: topEighteen.length, registeredPlayers: registered.length };
}
