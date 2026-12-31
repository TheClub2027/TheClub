import test from "node:test";
import assert from "node:assert/strict";
import { buildClubBadgeCatalogue, preferredClubEmblem } from "./club-badge-catalogue";
import { ENGLISH_CLUB_SEEDS } from "./league-pyramid";
import { WORLD_CLUB_SEEDS } from "./world-leagues";
import { CLUB_BADGE_EMBLEMS, CLUB_BADGE_SHAPES, CLUB_BADGE_FIELDS, getClubBadgeDesign } from "./game";

test("world catalogue is unique, deterministic and favours local devices", () => {
  const clubs = [...ENGLISH_CLUB_SEEDS, ...WORLD_CLUB_SEEDS];
  const build = (list: typeof clubs) => buildClubBadgeCatalogue(list, CLUB_BADGE_EMBLEMS, CLUB_BADGE_SHAPES.length, CLUB_BADGE_FIELDS.length, 10);
  const catalogue = build(clubs);
  assert.equal(catalogue.size, new Set(clubs.map(c => c.short)).size);
  assert.equal(new Set(catalogue.values()).size, catalogue.size);
  const actual = [...catalogue.keys()].map(id => {
    const badge = getClubBadgeDesign(id, ["#123456", "#abcdef"], 1900);
    return [badge.shape, badge.field, badge.emblem, badge.accent].join("|");
  });
  assert.equal(new Set(actual).size, catalogue.size);
  const reversed = build([...clubs].reverse());
  for (const [id, design] of catalogue) assert.equal(reversed.get(id), design);
  assert.equal(preferredClubEmblem("Harbour Mariners", "Port", CLUB_BADGE_EMBLEMS, "a"), "anchor");
  assert.equal(preferredClubEmblem("Castle Athletic", "Town", CLUB_BADGE_EMBLEMS, "b"), "castle");
});
