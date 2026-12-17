import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, startManagedMatch, getLiveMatchSubstitutionOptions, replaceInjuredMatchPlayer, getPlayerDetailedPositions, validateMatchdayManagementPlan } from "./game";
import { playerFootballQuality } from "./squad-quality";
import { getWorldPlayerDetails } from "./world-database";
import { assessRecruitmentInterest } from "./recruitment-interest";

test("goalkeeper quality uses goalkeeper attributes only", () => {
  const keeper = getWorldPlayerDetails("world-00001")!;
  const base = { ...keeper, position: "GK" as const, attributes: { ...keeper.attributes!, handling: 60, reactions: 60, positioning: 60, kicking: 60, jumping: 60, commandOfArea: 60, shotStopping: 60, reflexes: 60, communication: 60 } };
  assert.equal(playerFootballQuality(base), 60);
  assert.equal(playerFootballQuality({ ...base, overall: 99, attributes: { ...base.attributes, shooting: 99, finishing: 99, defending: 99 } }), 60);
  assert.ok(playerFootballQuality({ ...base, attributes: { ...base.attributes, reflexes: 90 } }) > 60);
});

test("generated forwards have stable specialised options", () => {
  const forward = Array.from({ length: 100 }, (_, i) => getWorldPlayerDetails(`world-${String(i+1).padStart(5,"0")}`)).find(p => p?.position === "FWD")!;
  assert.ok(forward.detailedPositionProficiency?.Po);
  assert.ok(forward.detailedPositionProficiency?.F9);
  assert.ok(getPlayerDetailedPositions(forward).length >= 1);
});

test("injury replacement is available and remains valid for later substitutions", () => {
  const career = startManagedMatch(createCareer("Review Manager", "EMT"), { substitutions: [], secondHalfDirective: "Balanced" }, 345);
  const options = getLiveMatchSubstitutionOptions(career);
  const outgoing = options.starting.find(p => p.position !== "GK")!;
  const incoming = options.bench.find(p => p.position !== "GK")!;
  career.activeMatch!.minute = 30;
  const injured = career.players.find(p => p.id === outgoing.id)!;
  injured.injuryWeeksRemaining = 2;
  career.activeMatch!.events.push({ id: "test-injury", minute: 30, type: "injury", clubId: career.clubId, playerId: outgoing.id, description: "Injury" });
  assert.ok(getLiveMatchSubstitutionOptions(career).starting.some(p => p.id === outgoing.id));
  const changed = replaceInjuredMatchPlayer(career, outgoing.id, incoming.id);
  assert.notEqual(changed, career);
  assert.ok(validateMatchdayManagementPlan(changed, changed.activeMatch!.plan));
});

test("elite young players can reject a lower-division move", () => {
  assert.equal(assessRecruitmentInterest({ ability: 83, age: 20, sourceReputation: 85, destinationReputation: 40, sourceTier: 1, destinationTier: 3, morale: 70 }).transfer, "Not interested");
});
