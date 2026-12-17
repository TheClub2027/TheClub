import test from "node:test";
import assert from "node:assert/strict";
import { advanceFormerPlayerCareer, createFormerPlayerCareer, employFormerPlayer, formerPlayerPublicRole, formerPlayerStaff } from "./former-player-careers";
import { searchWorldStaff } from "./world-staff-database";

const input = { id: "player-42", name: "Jordan Vale", age: 36, nationality: "English", clubId: "WPR",
  season: 4, ability: 78, leadership: 82, professionalism: 88, appearances: 320, position: "GK" };

test("retirement pathways persist and training gates staff appointments", () => {
  const record = createFormerPlayerCareer(input);
  assert.deepEqual(record, createFormerPlayerCareer(input));
  const training = Array.from({ length: 100 }, (_, i) => createFormerPlayerCareer({ ...input, id: "player-" + i }))
    .find(item => item.status === "Training")!;
  assert.ok(training);
  assert.equal(advanceFormerPlayerCareer(training, training.eligibleSeason - 1), training);
  assert.equal(formerPlayerStaff(training), null);
  const ready = advanceFormerPlayerCareer(training, training.eligibleSeason);
  const staff = formerPlayerStaff(ready)!;
  assert.ok(staff);
  const employed = employFormerPlayer(ready, 8, "CLUB");
  assert.equal(employed.status, "Employed");
  assert.equal(employed.employerId, "CLUB");
  assert.equal(employFormerPlayer(employed, 9, "OTHER"), employed);
  const results = searchWorldStaff("Jordan Vale", "All roles", "Available", 0, 10, {}, [staff]);
  assert.ok(results.people.some(person => person.id === staff.id));
});

test("public careers retain former identities without becoming club staff", () => {
  const record = { ...createFormerPlayerCareer(input), path: "Pundit" as const, status: "Available" as const };
  const active = advanceFormerPlayerCareer(record, record.eligibleSeason);
  assert.equal(active.status, "Employed");
  assert.equal(formerPlayerStaff(active), null);
  assert.equal(formerPlayerPublicRole(active)?.name, input.name);
  assert.equal(advanceFormerPlayerCareer(active, 6), active);
});
