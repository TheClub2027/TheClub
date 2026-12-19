import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, getClub, getSupporterApproval, normalizeCareer, setHomeTicketPrice } from "./game";

test("ticket decisions record ownership sentiment in the returned career and survive saving", () => {
  const career = createCareer("Supporter review", "WPR");
  const original = getClub(career);
  const next = setHomeTicketPrice(career, 45);
  const club = getClub(next);
  const observation = club.supporterHistory?.at(-1);
  assert.ok(observation);
  assert.equal(observation.ownership, getSupporterApproval(club, "ownership"));
  assert.equal(observation.manager, getSupporterApproval(club, "manager"));
  assert.equal(original.supporterHistory, undefined);
  assert.deepEqual(getClub(JSON.parse(JSON.stringify(next))).supporterHistory, club.supporterHistory);
});

test("legacy supporter cohorts migrate without inflating the crowd or losing approval", () => {
  const career = createCareer("Supporter migration", "WPR");
  const club = getClub(career);
  const added = new Set(["season-tickets", "organised", "casuals", "corporate", "trust"]);
  const legacy = club.supporterGroups!.filter(group => !added.has(group.id));
  const regular = legacy.find(group => group.id === "regulars")!;
  regular.followers = 10000;
  regular.managerApproval = 31;
  regular.ownershipApproval = 78;
  club.supporterGroups = legacy;
  const population = legacy.reduce((sum, group) => sum + group.followers, 0);
  const migrated = getClub(normalizeCareer(career)).supporterGroups!;
  assert.equal(migrated.length, 10);
  assert.equal(migrated.reduce((sum, group) => sum + group.followers, 0), population);
  assert.equal(migrated.find(group => group.id === "trust")?.ownershipApproval, 78);
  assert.equal(migrated.find(group => group.id === "organised")?.managerApproval, 31);
  assert.ok(migrated.every(group => group.priorities?.length));
});
