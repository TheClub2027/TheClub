import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, getScoutingReport, negotiatePlayerLoan, endPlayerLoan } from "./game";
import { systemKey } from "./training-planner";

test("an unscouted player can agree a loan during the registration window", () => {
  const career = createCareer("Loan access QA", "WPR");
  const target = career.players.find(player => player.age >= 18 && player.contractYears > 0 && player.clubId && player.clubId !== career.clubId)!;
  assert.equal(getScoutingReport(career, target.id), null);
  const fee = Math.max(5_000, Math.round(target.value * .012 / 1_000) * 1_000);
  const result = negotiatePlayerLoan(career, target.id, { loanClubId: career.clubId, loanFee: fee, wageContributionPercent: 50, durationRounds: 1 });
  assert.equal(result.status, "accepted", result.message);
  assert.equal(result.career.players.find(player => player.id === target.id)?.clubId, career.clubId);
  const parent = career.clubs.find(club => club.id === target.clubId)!;
  const learned = result.career.players.find(player => player.id === target.id)?.systemFamiliarity;
  if (parent.aiTactics) assert.ok(learned?.[systemKey(parent.aiTactics.formation, parent.aiTactics.style)] !== undefined);
  const loan = result.career.playerLoans?.find(item => item.playerId === target.id && item.status === "Active");
  assert.ok(loan);
  assert.ok(result.career.transferHistory?.some(move => move.id === loan.id && move.movementKind === "Loan"));
  const returned = endPlayerLoan(result.career, loan.id);
  assert.deepEqual(returned.players.find(player => player.id === target.id)?.systemFamiliarity, learned);
  assert.ok(returned.transferHistory?.some(move => move.id === loan.id + "-return" && move.movementKind === "Loan return"));
});
