import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, getScoutingReport, negotiatePlayerLoan } from "./game";

test("an unscouted player can agree a loan during the registration window", () => {
  const career = createCareer("Loan access QA", "WPR");
  const target = career.players.find(player => player.age >= 18 && player.contractYears > 0 && player.clubId && player.clubId !== career.clubId)!;
  assert.equal(getScoutingReport(career, target.id), null);
  const fee = Math.max(5_000, Math.round(target.value * .012 / 1_000) * 1_000);
  const result = negotiatePlayerLoan(career, target.id, { loanClubId: career.clubId, loanFee: fee, wageContributionPercent: 50, durationRounds: 1 });
  assert.equal(result.status, "accepted", result.message);
  assert.equal(result.career.players.find(player => player.id === target.id)?.clubId, career.clubId);
});
