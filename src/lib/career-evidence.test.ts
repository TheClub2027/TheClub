import test from "node:test";
import assert from "node:assert/strict";
import { appointmentOperatingEvidence, appointmentTransferEvidence, homecomingEvidence, recordAppointmentOperatingStatement, recordedAppointmentOperatingEvidence } from "./career-evidence";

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

test("operating evidence is attributed to the right spell and excludes debt principal", () => {
  const breakdown = [
    { category: "Income" as const, label: "Gate receipts", amount: 1000 },
    { category: "Expenditure" as const, label: "Club staff wages", amount: 400 },
    { category: "Expenditure" as const, label: "Utilities", amount: 100 },
    { category: "Expenditure" as const, label: "Debt repayment", amount: 200 },
  ];
  const entries = [
    { appointmentId: "first", clubId: "a", amount: 300, breakdown },
    { appointmentId: "second", clubId: "b", amount: 300, breakdown },
    { amount: 300, breakdown },
    { appointmentId: "second", clubId: "a", amount: 10 },
  ];
  assert.deepEqual(appointmentOperatingEvidence([first, second], entries), {
    income: 1000, expenditure: 500, wages: 400, net: 500, statements: 1, wageShare: 40,
  });
});

test("annual operating records survive ledger trimming and keep separate appointments", () => {
  const entry = { appointmentId: "first", clubId: "a", amount: 500, breakdown: [
    { category: "Income" as const, label: "Gate receipts", amount: 1000 },
    { category: "Expenditure" as const, label: "Player wages", amount: 400 },
    { category: "Expenditure" as const, label: "Debt repayment", amount: 100 },
  ] };
  let records = recordAppointmentOperatingStatement([], entry, 1);
  records = recordAppointmentOperatingStatement(records, entry, 1);
  records = recordAppointmentOperatingStatement(records, { ...entry, appointmentId: "second" }, 2);
  records = recordAppointmentOperatingStatement(records, { ...entry, appointmentId: undefined }, 2);
  assert.equal(records.length, 2);
  assert.deepEqual(recordedAppointmentOperatingEvidence([first], records), {
    income: 2000, expenditure: 800, wages: 800, statements: 2, net: 1200, wageShare: 40,
  });
  assert.equal(recordedAppointmentOperatingEvidence([first, second], records).statements, 3);
});
