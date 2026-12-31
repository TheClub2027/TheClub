import test from "node:test";
import assert from "node:assert/strict";
import { regionalNews } from "./regional-news";
import type { NewsItem } from "./game";
import { aggregateCompetitionLeaders } from "./competition-overview";

test("regional news respects clubs, season and private briefings", () => {
  const base: NewsItem = { id: "story", date: "2026-08-12", headline: "Result", body: "Report", type: "match", relatedClubIds: ["a"] };
  const news = [base, { ...base, id: "private", inboxCategory: "Training" as const },
    { ...base, id: "asia", relatedClubIds: ["b"] }, { ...base, id: "old", date: "2025-08-12" }];
  const countries = new Map([["a", "England"], ["b", "Japan"]]);
  assert.deepEqual(regionalNews(news, "Europe", 1, countries, 1).map(n => n.id), ["story"]);
  assert.deepEqual(regionalNews(news, "World", 1, countries, 1).map(n => n.id), ["story", "asia"]);
  assert.deepEqual(regionalNews(news, "Europe", 2, countries, 2), []);
});

test("combined leader records sum across competitions and weight ratings by appearances", () => {
  const base = { id: "p", name: "Player", clubId: "a", leagueId: "league", appearances: 6, goals: 4, assists: 2, cleanSheets: 0, rating: 7 };
  const [total] = aggregateCompetitionLeaders([base, { ...base, leagueId: "cup", appearances: 2, goals: 1, assists: 0, rating: 9 }]);
  assert.equal(total.appearances, 8);
  assert.equal(total.goals, 5);
  assert.equal(total.rating, 7.5);
  assert.equal(total.leagueId, "Multiple competitions");
});

test("competition-only reports appear in their region without a linked club", () => {
  const story: NewsItem = { id: "continental-round-1", date: "2026-09-01", headline: "Cup results", body: "Round complete", type: "match", source: "European Cup" };
  const regions = new Map([["European Cup", "Europe"]]);
  assert.deepEqual(regionalNews([story], "Europe", 1, new Map(), 1, regions), [story]);
  assert.deepEqual(regionalNews([story], "Asia", 1, new Map(), 1, regions), []);
});

test("country selection excludes other countries before applying the news limit", () => {
  const base: NewsItem = { id: "english", date: "2026-09-01", headline: "Result", body: "Report", type: "match", relatedClubIds: ["a"] };
  const news = [...Array.from({ length: 10 }, (_, i) => ({ ...base, id: "spain-" + i, relatedClubIds: ["b"] })), base];
  const clubs = new Map([["a", "England"], ["b", "Spain"]]);
  assert.deepEqual(regionalNews(news, "Europe", 1, clubs, 1, new Map(), "England").map(n => n.id), ["english"]);
});
