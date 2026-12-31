import test from "node:test";
import assert from "node:assert/strict";
import { extractMediaCommitments, getMediaPerson, rememberMediaCommitments, reviewMediaCommitment, updateMediaRelationship } from "./media-personalities";

test("only explicit positive commitments are recorded and retained across interviews", () => {
  assert.equal(extractMediaCommitments("We might press high. We will not keep the ball.", "one", "2026-08-01").length, 0);
  const person = getMediaPerson("Journalist", 1)!;
  const first = updateMediaRelationship(undefined, person, "club", "one", "measured-form", "We will press high and keep the ball.");
  const saved = rememberMediaCommitments(first, [first.lastStatement], "2026-08-01");
  assert.deepEqual(saved.commitments?.map(c => c.topic), ["possession", "pressing"]);
  const next = updateMediaRelationship(saved, person, "club", "two", "no-comment", "No comment");
  assert.deepEqual(next.commitments, saved.commitments);
  assert.deepEqual(rememberMediaCommitments(saved, [first.lastStatement], "2026-08-01").commitments, saved.commitments);
});

test("public promises are reviewed only after three later competitive observations", () => {
  const commitment = { id: "a", topic: "possession" as const, date: "2026-08-01" };
  const matches = ["01", "03", "06", "10"].map((d,i) => ({ date: `2026-08-${d}`, possession: i ? 60 : 20, offBall: "High press", youthMinutes: 40 }));
  assert.equal(reviewMediaCommitment(commitment, matches.slice(0,3)), null);
  assert.deepEqual(reviewMediaCommitment(commitment, matches), { delivered: true, value: 60, count: 3 });
  assert.equal(reviewMediaCommitment({ ...commitment, reviewed: true }, matches), null);
  assert.equal(reviewMediaCommitment({ ...commitment, topic: "pressing" }, matches.map(m => ({ ...m, offBall: "Mid block" })))?.delivered, false);
  assert.equal(reviewMediaCommitment({ ...commitment, topic: "youth" }, matches)?.delivered, true);
});
