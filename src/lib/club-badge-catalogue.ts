import type { ClubBadgeEmblem } from "./game";

type Identity = { short: string; name: string; city: string };

function hash(value: string) {
  let h = 2166136261;
  for (const char of value) h = Math.imul(h ^ char.codePointAt(0)!, 16777619);
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d);
  return (h ^ (h >>> 15)) >>> 0;
}

// Local names and club nicknames can suggest a device without imposing the same
// symbol on every club from a city. Other clubs receive a varied heraldic device.
const motifs: [ClubBadgeEmblem, RegExp][] = [
  ["lighthouse", /lighthouse|beacon/], ["anchor", /anchor|dock|mariner/],
  ["ship", /ship|sailor|naval/], ["bridge", /bridge|viaduct/],
  ["castle", /castle|fortress/], ["tower", /tower|citadel/],
  ["stag", /stag|deer|hart/], ["fox", /fox/], ["badger", /badger/],
  ["ram", /\brams?\b/], ["lion", /lion/], ["eagle", /eagle/],
  ["falcon", /falcon|hawk/], ["heron", /heron|crane/], ["horse", /horse|stallion/],
  ["boar", /boar/], ["rose", /rose/], ["pine", /pine|firwood/],
  ["fern", /fern/], ["oak", /oak/], ["mountain", /mountain|alpine/],
  ["mill", /mill/], ["wheel", /railway|wheel/], ["river", /river|waterside/],
  ["crown", /crown|royal/], ["torch", /torch/], ["flame", /flame/],
  ["phoenix", /phoenix/], ["compass", /compass|northstar/],
];

export function preferredClubEmblem(name: string, city: string, emblems: readonly ClubBadgeEmblem[], id: string) {
  const words = `${name} ${city}`.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, " ");
  const match = motifs.find(([emblem, pattern]) => emblems.includes(emblem) && pattern.test(words));
  return match?.[0] ?? emblems[hash(id + ":device") % emblems.length];
}

/** Allocate distinct designs in a stable order, favouring local heraldic motifs. */
export function buildClubBadgeCatalogue(clubs: readonly Identity[], emblems: readonly ClubBadgeEmblem[],
  shapes: number, fields: number, accents: number) {
  const perDevice = shapes * fields * accents;
  const total = perDevice * emblems.length;
  const allocated = new Set<number>();
  const result = new Map<string, number>();
  const unique = new Map(clubs.map(club => [club.short, club]));
  for (const club of [...unique.values()].sort((a, b) => a.short < b.short ? -1 : a.short > b.short ? 1 : 0)) {
    const emblem = preferredClubEmblem(club.name, club.city, emblems, club.short);
    const preferred = emblems.indexOf(emblem);
    let index: number | undefined;
    for (let deviceOffset = 0; deviceOffset < emblems.length && index === undefined; deviceOffset++) {
      const device = (preferred + deviceOffset) % emblems.length;
      const start = hash(club.short + ":layout") % perDevice;
      for (let step = 0; step < perDevice; step++) {
        const slot = (start + step) % perDevice;
        const candidate = slot % (shapes * fields) + device * shapes * fields
          + Math.floor(slot / (shapes * fields)) * shapes * fields * emblems.length;
        if (!allocated.has(candidate)) { index = candidate; break; }
      }
    }
    if (index === undefined) throw new Error(`Club badge catalogue exceeds ${total} designs`);
    allocated.add(index);
    result.set(club.short, index);
  }
  return result;
}
