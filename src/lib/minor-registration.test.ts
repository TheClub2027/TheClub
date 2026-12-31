import test from "node:test";
import assert from "node:assert/strict";
import { canRequestEuMinorClearance, documentedMinorBasis, minorTransferDecision, simulatedMinorCircumstances } from "./minor-registration";

test("minors need documented clearance across associations", () => {
  const base = { age: 17, sourceCountry: "France", destinationCountry: "Germany", academyLevel: 3 };
  assert.equal(minorTransferDecision(base).allowed, false);
  assert.equal(canRequestEuMinorClearance(17, "France", "Germany", 3), true);
  assert.equal(minorTransferDecision({ ...base, clearance: { destinationCountry: "Germany", basis: "EU/EEA pathway", approved: true } }).allowed, true);
  assert.equal(minorTransferDecision({ ...base, destinationCountry: "England", clearance: { destinationCountry: "England", basis: "EU/EEA pathway", approved: true } }).allowed, false);
  assert.equal(canRequestEuMinorClearance(15, "France", "Germany", 3), false);
  assert.equal(canRequestEuMinorClearance(17, "France", "Germany", 1), false);
  assert.equal(minorTransferDecision({ ...base, sourceCountry: "Germany" }).allowed, true);
  assert.equal(minorTransferDecision({ ...base, age: 18 }).allowed, true);
  assert.equal(minorTransferDecision({ ...base, sourceCountry: undefined }).allowed, false);
  assert.equal(minorTransferDecision({ ...base, destinationClubId: "second", clearance: { destinationCountry: "Germany", destinationClubId: "first", basis: "EU/EEA pathway", approved: true } }).allowed, false);
});

test("exception requests require independent circumstances and valid border distances", () => {
  const base = { age: 17, sourceCountry: "England", destinationCountry: "France", destinationClubId: "fr-1", academyLevel: 4 };
  assert.equal(documentedMinorBasis(base), null);
  assert.equal(documentedMinorBasis({ ...base, circumstances: { familyRelocation: { destinationCountry: "France", nonFootballReasonVerified: false } } }), null);
  assert.equal(documentedMinorBasis({ ...base, circumstances: { familyRelocation: { destinationCountry: "France", nonFootballReasonVerified: true } } }), "Family relocation");
  const border = { sourceCountry: "England", destinationCountry: "France", destinationClubId: "fr-1", homeToBorderKm: 20, clubToBorderKm: 30, homeToClubKm: 70, remainsAtHome: true, associationsAgree: true };
  assert.equal(documentedMinorBasis({ ...base, circumstances: { border } }), "Border");
  assert.equal(documentedMinorBasis({ ...base, circumstances: { border: { ...border, homeToClubKm: 101 } } }), null);
  assert.equal(documentedMinorBasis({ ...base, circumstances: { border: { ...border, associationsAgree: false } } }), null);
  assert.deepEqual(simulatedMinorCircumstances("player-123", "England"), simulatedMinorCircumstances("player-123", "England"));
});

test("simulated border cases remain tied to the actual towns and club", () => {
  const context = { sourceCity: "Lille", destinationCountry: "Belgium", destinationCity: "Tournai", destinationClubId: "tour-1" };
  const id = Array.from({ length: 1000 }, (_, i) => `youth-${i}`).find(key => simulatedMinorCircumstances(key, "France", context).border);
  assert.ok(id);
  const circumstances = simulatedMinorCircumstances(id, "France", context);
  assert.equal(documentedMinorBasis({ age: 15, sourceCountry: "France", destinationCountry: "Belgium", destinationClubId: "tour-1", academyLevel: 3, circumstances }), "Border");
  assert.equal(simulatedMinorCircumstances(id, "France", { ...context, destinationCity: "Paris" }).border, undefined);
  assert.equal(documentedMinorBasis({ age: 15, sourceCountry: "France", destinationCountry: "Belgium", destinationClubId: "tour-2", academyLevel: 3, circumstances }), null);
});
