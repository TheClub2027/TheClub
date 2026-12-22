import test from "node:test";
import assert from "node:assert/strict";
import { appointmentTransferEvidence, homecomingEvidence } from "./career-evidence";

const first = { id: "first", clubId: "a", startSeason: 1, endSeason: 2, endReason: "Dismissed", seasons: [] };
const second = { id: "second", clubId: "a", startSeason: 2, endSeason: null, endReason: null, seasons: [{ position: 1, champion: true, promoted: true }] };

test("transfer evidence follows the specific spell and flags ambiguous legacy records", () => {
  const transfers = [
    { season: 2, fromClubId: null, toClubId: "a", fee: 100, appointmentId: "second" },
    { season: 2, fromClubId: "a", toClubId: "b", fee: 50, appointmentId: "first" },
    { season: 2, fromClubId: "a", toClubId: "b", fee: 999 },
    { season: 1, fromClubId: "a", toClubId: "b", fee: 20 },
  ];
  assert.deepEqual(appointmentTransferEvidence([first, second], transfers), { income: 70, spending: 100, profit: -30, uncertain: 1 });
});

test("homecoming considers the last completed spell and its results", () => {
  assert.equal(homecomingEvidence([first, second], "b"), null);
  assert.equal(homecomingEvidence([first, second], "a")?.value, 42);
  const successful = { ...first, endReason: "Moved", seasons: second.seasons };
  assert.equal(homecomingEvidence([successful, second], "a")?.value, 85);
});
