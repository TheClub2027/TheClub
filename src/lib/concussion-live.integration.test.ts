import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, startManagedMatch, getLiveMatchSubstitutionOptions, makeAdditionalMatchSubstitution, getLiveSubstitutionAllowance } from "./game";

test("a suspected concussion permits one permanent replacement and gives the opponent an extra", () => {
  const career = createCareer("Concussion test", "WPR");
  const started = startManagedMatch(career, { substitutions: [], secondHalfDirective: "Balanced" }, 827351, true);
  assert.ok(started.activeMatch);
  const live = started.activeMatch;
  live.minute = 50;
  const options = getLiveMatchSubstitutionOptions(started);
  const off = options.starting.find(p => p.position !== "GK")!;
  const on = options.bench.find(p => p.position !== "GK")!;
  assert.ok(off && on);
  live.events.push({ id: "head", minute: 50, type: "injury", clubId: started.clubId, playerId: off.id, injuryKind: "head", description: "Suspected concussion" });
  assert.equal(makeAdditionalMatchSubstitution(started, off.id, on.id, "additional"), started);
  const replaced = makeAdditionalMatchSubstitution(started, off.id, on.id, "concussion");
  assert.notEqual(replaced, started);
  assert.equal(getLiveSubstitutionAllowance(replaced).normalRemaining, 5);
  assert.equal(getLiveSubstitutionAllowance(replaced).concussionAvailable, false);
  assert.equal(makeAdditionalMatchSubstitution(replaced, off.id, on.id, "concussion"), replaced);
  const opponent = replaced.activeMatch!.fixtureId + "-opponent";
  replaced.activeMatch!.events.push({ id: "opponent-head", minute: 50, type: "substitution", clubId: opponent, substitutionKind: "concussion", description: "Opponent replacement" });
  assert.equal(getLiveSubstitutionAllowance(replaced).additionalAvailable, true);
});
