import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, getClub, refreshSupporterConcerns, respondToSupporterEvent } from "./game";

test("ticket protests can be resolved with a lasting price commitment", () => {
  const career = createCareer("Supporter meeting", "WPR");
  const club = getClub(career);
  club.ticketPrice = 80;
  refreshSupporterConcerns(career, club, "2026-07-01");
  const event = club.supporterEvents!.find(item => item.status === "Open")!;
  assert.equal(event.kind, "ticket-prices");
  const resolved = respondToSupporterEvent(career, club.id, event.id, "commit");
  const updated = getClub(resolved);
  assert.ok(updated.ticketPrice! < 80);
  assert.equal(updated.supporterEvents![0].status, "Resolved");
  assert.equal(updated.supporterEvents![0].response, "commit");
  assert.equal(event.status, "Open", "the original career is unchanged");
  assert.equal(respondToSupporterEvent(resolved, club.id, event.id, "commit"), resolved);
});
