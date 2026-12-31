import test from "node:test";
import assert from "node:assert/strict";
import { assessTransferReinvestment, transferPerformanceReview, type TransferStory } from "./football-consequences";
import type { Career, Fixture, Player, TransferRecord } from "./game";

const story: TransferStory = { id: "sale", playerName: "Alex", fee: 1000000, rating: 70, rank: 1,
  salesIndex: 0, season: 1, clubId: "club", destination: "Other", position: "MID", createdDate: "2026-08-01", priorSameDayFixtureIds: ["old"] };
const transfer = (id: string, playerId: string, season = 1, movementKind?: TransferRecord["movementKind"]) =>
  ({ id, playerId, season, toClubId: "club", fee: 100, movementKind } as TransferRecord);
const player = (id: string, position: Player["position"], overall: number) => ({ id, name: id, position, overall,
  attributes: { passing: 75, vision: 72, composure: 69 } } as Player);
const assess = (arrivals: TransferRecord[], players: Player[]) => assessTransferReinvestment(story, {
  transferHistory: [transfer("sale", "alex"), ...arrivals], players, style: "Possession"
} as Pick<Career, "transferHistory" | "players" | "style">);

test("unrelated signings and loans do not count as a permanent replacement", () => {
  const players = [player("keeper", "GK", 90), player("loan", "MID", 80), player("new", "MID", 71)];
  assert.equal(assess([transfer("a", "keeper")], players).verdict, "uncovered");
  assert.equal(assess([transfer("a", "loan", 1, "Loan")], players).verdict, "partial");
  const result = assess([transfer("a", "keeper"), transfer("b", "new")], players);
  assert.equal(result.verdict, "replaced");
  assert.equal(result.fit, 72);
});

test("old seasons and loan returns do not count towards reinvestment", () => {
  assert.equal(assess([transfer("a", "new", 2), transfer("b", "new", 1, "Loan return")], [player("new", "MID", 80)]).verdict, "pending");
});

test("detailed roles prevent an opposite-side defender from covering a full-back sale", () => {
  const left = { ...story, position: "DEF" as const, detailedPosition: "DL" as const };
  const right = player("right", "DEF", 80);
  const leftCover = player("cover", "DEF", 72);
  const career = { transferHistory: [transfer("sale", "alex"), transfer("a", "right"), transfer("b", "cover")],
    players: [right, leftCover], style: "Possession" } as Pick<Career, "transferHistory" | "players" | "style">;
  const resolve = (p: Player) => p.id === "right" ? [{ position: "DR" as const, proficiency: 100 }]
    : [{ position: "DL" as const, proficiency: 80 }];
  const result = assessTransferReinvestment(left, career, resolve);
  assert.equal(result.verdict, "replaced");
  assert.equal(result.best?.player.id, "cover");
  assert.equal(assessTransferReinvestment(left, { ...career, transferHistory: career.transferHistory!.slice(0, 2) }, resolve).verdict, "uncovered");
});

test("performance review excludes prior same-day games, friendlies and unplayed fixtures", () => {
  const fixture = (id: string, date: string, homeGoals: number, awayGoals: number, extra = {}) =>
    ({ id, date, homeClubId: "club", awayClubId: "other", played: true, homeGoals, awayGoals, round: 1, ...extra } as Fixture);
  const fixtures = [fixture("old", "2026-08-01", 8, 0), fixture("friendly", "2026-08-02", 9, 0, { competition: "friendly" }),
    fixture("future", "2026-08-03", 0, 0, { played: false }), fixture("a", "2026-08-04", 2, 0),
    fixture("b", "2026-08-08", 1, 1), fixture("c", "2026-08-12", 0, 2)];
  assert.equal(transferPerformanceReview(story, fixtures.slice(0, -1)), null);
  assert.deepEqual(transferPerformanceReview(story, fixtures), { count: 3, wins: 1, draws: 1, losses: 1, goalsFor: 3, goalsAgainst: 3 });
});
