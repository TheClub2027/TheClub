import test from "node:test";
import assert from "node:assert/strict";
import { getMatchKitColours, kitColourDistance } from "./match-kit-colours";
import { pressQuestionJournalist, JOURNALISTS_PER_COUNTRY } from "./media-personalities";

test("clashing club colours produce distinct outfield and keeper kits", () => {
  const kits = getMatchKitColours(["#123456", "#ffffff"], ["#123456", "#eeeeee"]);
  assert.ok(kitColourDistance(kits.home.outfield, kits.away.outfield) >= 85);
  assert.ok(kitColourDistance(kits.home.keeper, kits.away.keeper) > 40);
  assert.notEqual(kits.home.keeper, kits.home.outfield);
});

test("press questions rotate correspondents within the country desk", () => {
  const people = Array.from({ length: JOURNALISTS_PER_COUNTRY }, (_, i) => pressQuestionJournalist("club", "fixture", "England", i));
  assert.equal(new Set(people.map(person => person.id)).size, JOURNALISTS_PER_COUNTRY);
  assert.ok(people.every(person => person.country === "England"));
  assert.equal(pressQuestionJournalist("club", "fixture", "England", 0).id, people[0].id);
});
