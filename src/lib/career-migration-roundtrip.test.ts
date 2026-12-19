import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, normalizeCareer } from "./game";

test("legacy career migration remains stable through repeated JSON recovery", () => {
  const original = createCareer("Recovery QA", "WPR");
  const legacy = JSON.parse(JSON.stringify(original)) as typeof original;
  // Older saves did not have a saved registration plan or a local revision.
  delete legacy.registrationPlan;
  delete legacy.registrationPlansByClub;
  let restored = normalizeCareer(legacy);
  const ids = restored.players.map(player => player.id);
  const fixtures = restored.fixtures.map(fixture => fixture.id);
  const clubId = restored.clubId;
  for (let i = 0; i < 3; i++) {
    restored = normalizeCareer(JSON.parse(JSON.stringify(restored)) as typeof original);
    assert.equal(restored.clubId, clubId);
    assert.deepEqual(restored.players.map(player => player.id), ids);
    assert.deepEqual(restored.fixtures.map(fixture => fixture.id), fixtures);
    assert.equal(new Set(ids).size, ids.length);
  }
});
