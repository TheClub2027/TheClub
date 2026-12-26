import test from "node:test";
import assert from "node:assert/strict";
import type { Career, TransferRecord } from "./game";
import { getPlayerTradingReport } from "./player-trading-report";

function transfer(id: string, playerId: string, from: string | null, to: string, fee: number, season: number): TransferRecord {
  return { id, playerId, playerName: playerId, fromClubId: from, fromClubName: from ?? "Free Agent",
    toClubId: to, toClubName: to, fee, season, date: `${2026 + season}-07-01` };
}

test("trading reports distinguish known, free and unknown costs across club spells", () => {
  const history = [
    transfer("a", "returning", "other", "home", 100, 1),
    transfer("b", "returning", "home", "other", 150, 2),
    transfer("c", "returning", "other", "home", 200, 3),
    transfer("d", "free", null, "home", 0, 3),
    transfer("e", "unknownSold", "home", "other", 90, 3),
    transfer("f", "free", "home", "other", 50, 4),
    transfer("g", "outsider", "other", "third", 999, 4),
  ];
  const career = { season: 4, transferHistory: [...history, history[0]], players: [
    { id: "returning", name: "Returning", clubId: "home", value: 250 },
    { id: "unknown", name: "Unknown", clubId: "home", value: 80 },
    { id: "outsider", name: "Outsider", clubId: "third", value: 999 },
  ] } as unknown as Career;
  const report = getPlayerTradingReport(career, "home");
  assert.equal(report.currentValue, 330);
  assert.equal(report.knownPurchaseCost, 200);
  assert.equal(report.unrealised, 50);
  assert.equal(report.realised, 100);
  assert.equal(report.unknownCurrentCosts, 1);
  assert.equal(report.unknownSoldCosts, 1);
  assert.equal(report.sold.length, 3);
  assert.equal(report.sold.find(row => row.playerId === "free")?.purchasePrice, 0);
  assert.equal(report.current.find(row => row.playerId === "returning")?.purchasePrice, 200);
});

test("loaned players remain assets of the parent club", () => {
  const career = { season: 2, transferHistory: [transfer("a", "loaned", "other", "parent", 100, 1)],
    players: [{ id: "loaned", name: "Loaned", clubId: "borrower", value: 140 }],
    playerLoans: [{ playerId: "loaned", parentClubId: "parent", loanClubId: "borrower", loanClubName: "Borrower", status: "Active" }]
  } as unknown as Career;
  assert.equal(getPlayerTradingReport(career, "parent").current[0]?.profit, 40);
  assert.equal(getPlayerTradingReport(career, "borrower").current.length, 0);
});
