import { strict as assert } from "node:assert";
import { test } from "node:test";
import { buildPromotionPlayoff } from "./promotion-playoffs";

test("promotion brackets preserve qualifiers and the selected champion", () => {
  for (const count of [2, 4, 6]) {
    const clubs = Array.from({ length: count }, (_, i) => "club-" + i);
    for (const champion of clubs) {
      const matches = buildPromotionPlayoff(clubs, champion, "season");
      assert.equal(matches.length, count - 1);
      assert.equal(matches.at(-1)?.winnerClubId, champion);
      const defeated = new Set<string>();
      for (const match of matches) {
        assert.ok(!defeated.has(match.homeClubId) && !defeated.has(match.awayClubId));
        assert.equal(match.homeGoals > match.awayGoals ? match.homeClubId : match.awayClubId, match.winnerClubId);
        defeated.add(match.winnerClubId === match.homeClubId ? match.awayClubId : match.homeClubId);
      }
    }
  }
});
test("invalid qualification is rejected", () => {
  assert.deepEqual(buildPromotionPlayoff(["a", "a"], "a", "seed"), []);
  assert.deepEqual(buildPromotionPlayoff(["a", "b"], "c", "seed"), []);
});
