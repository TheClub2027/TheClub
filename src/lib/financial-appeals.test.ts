import test from "node:test";
import assert from "node:assert/strict";
import { evaluateFinancialAppeal, financialAppealDeadline } from "./financial-appeals";
import { appealFinancialSanction, createCareer, getClub, hasActiveFinancialRegistrationEmbargo } from "./game";

test("financial appeal decisions distinguish recovery, partial mitigation and failure", () => {
  const base = { points: 6, embargo: true, ratioLimit: .9, projectedResult: 100 };
  assert.deepEqual([.7, .88, 1].map(squadRatio => {
    const result = evaluateFinancialAppeal({ ...base, squadRatio });
    return [result.outcome, result.points, result.embargo];
  }), [["Upheld", 0, false], ["Reduced", 3, true], ["Dismissed", 6, true]]);
  assert.equal(evaluateFinancialAppeal({ ...base, squadRatio: .5, projectedResult: -1 }).outcome, "Dismissed");
  assert.equal(financialAppealDeadline(2), "2027-07-15");
});

test("appeals are recorded once and change the actual sanction", () => {
  const career = createCareer("Appeal QA", "WPR");
  getClub(career).financialSanction = { season: career.season, issuedAfterSeason: career.season - 1, pointsDeducted: 6, registrationEmbargo: true, reason: "Review breach" };
  const appealed = appealFinancialSanction(career);
  const club = getClub(appealed);
  assert.equal(club.financialAppeals?.length, 1);
  assert.equal(club.financialAppeals?.[0].originalPoints, 6);
  assert.equal(hasActiveFinancialRegistrationEmbargo(appealed), club.financialSanction?.registrationEmbargo);
  assert.equal(appealFinancialSanction(appealed), appealed);
  assert.equal(getClub(career).financialSanction?.pointsDeducted, 6);
  assert.equal(appealFinancialSanction({ ...career, calendarDate: "2026-07-16" }).clubs, career.clubs);
});
