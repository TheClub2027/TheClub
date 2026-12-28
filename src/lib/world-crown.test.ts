import test from "node:test";
import assert from "node:assert/strict";
import { backgroundCrownCandidate, backgroundCrownScore, chooseWorldCrown, worldCrownAward, type CrownCandidate } from "./world-crown";
import { simulateWorldCountrySeason } from "./world-season-simulation";
import { WORLD_CLUB_SEEDS } from "./world-leagues";
import { applyWorldCrownReview, retryWorldCrownReview } from "../app/use-world-crown-review";
import type { Career } from "./game";

const candidate = (id: string, score: number, appearances = 30): CrownCandidate => ({
  season: 1, playerId: id, playerName: id, clubId: "club", clubName: "Club",
  leagueId: "league", leagueName: "League", appearances, goals: 12, assists: 5, cleanSheets: 0, performanceScore: score,
});

test("World Crown requires sustained appearances and uses stable ties", () => {
  assert.equal(chooseWorldCrown([candidate("z", 99, 2), candidate("b", 85), candidate("a", 85)])?.playerId, "a");
  assert.equal(chooseWorldCrown([]), undefined);
  assert.ok(backgroundCrownScore({ position: "FWD", appearances: 30, goals: 25, assists: 8, cleanSheets: 0 }, 1) >
    backgroundCrownScore({ position: "FWD", appearances: 30, goals: 1, assists: 1, cleanSheets: 0 }, 1));
});

test("recorded background seasons compete with active candidates", () => {
  const summary = simulateWorldCountrySeason(1, "Spain")!.summary;
  const background = backgroundCrownCandidate(summary)!;
  assert.ok(background.playerId.startsWith("world-history-player-"));
  assert.ok(background.appearances >= 10);
  assert.equal(background.clubName, WORLD_CLUB_SEEDS.find(c => c.short === background.clubId)?.name);
  assert.notEqual(background.clubName, background.clubId, "award stories use the public club name");
  assert.equal(backgroundCrownCandidate({ ...summary, rosterMarketVersion: 1 }), undefined);
  const award = worldCrownAward({ season: 1, summaries: [summary], activeWinner: candidate("active", 35) })!;
  assert.equal(award.playerId, background.playerId);
  assert.equal(award.leagueId, "career-world");
  assert.equal(worldCrownAward({ season: 1, summaries: [summary], activeWinner: candidate("active", 99) })?.playerId, "active");
});

test("review replaces the provisional award once and preserves intervening news", () => {
  const old = { ...candidate("old", 75), id: "old-award", award: "World Player of the Year", leagueId: "career-world" };
  const award = { ...old, id: "new-award", playerId: "new", playerName: "new" };
  const career = { id: "save", pendingWorldCrownSeasons: [1], awardHistory: [old], news: [{ id: "intervening", headline: "News" }] } as unknown as Career;
  const updated = applyWorldCrownReview(career, 1, award as Parameters<typeof applyWorldCrownReview>[2]);
  assert.equal(updated.awardHistory?.length, 1);
  assert.equal(updated.awardHistory?.[0].playerId, "new");
  assert.ok(updated.news.some(n => n.id === "intervening"));
  assert.ok(updated.news.some(n => n.id === "world-crown-review-s1"));
  assert.equal(applyWorldCrownReview(updated, 1, null), updated);
});

test("failed reviews can be retried without losing other seasons", () => {
  const career = { id: "save", pendingWorldCrownSeasons: [1, 2], worldCrownReviewErrors: { 1: "failed", 2: "failed" }, news: [] } as unknown as Career;
  const retry = retryWorldCrownReview(career, 1);
  assert.deepEqual(retry.pendingWorldCrownSeasons, [1, 2]);
  assert.equal(retry.worldCrownReviewErrors?.[1], undefined);
  assert.equal(retry.worldCrownReviewErrors?.[2], "failed");
  assert.equal(retryWorldCrownReview(retry, 1), retry);
  const done = applyWorldCrownReview(career, 1, null);
  assert.deepEqual(done.pendingWorldCrownSeasons, [2]);
  assert.equal(done.worldCrownReviewErrors?.[1], undefined);
  assert.equal(done.worldCrownReviewErrors?.[2], "failed");
});