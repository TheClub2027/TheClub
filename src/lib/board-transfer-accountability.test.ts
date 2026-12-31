import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, reviewClubBoardTransfer, type TransferRecord } from "./game";

test("both boards review a permanent move once, with role-specific evidence", () => {
  const career = createCareer("Board transfer review", "WPR");
  const seller = career.clubs.find(c => c.id === career.clubId)!;
  const buyer = career.clubs.find(c => c.id !== seller.id && c.board?.length)!;
  const transfer: TransferRecord = { id: "review-test", season: career.season, playerId: "captain", playerName: "Captain",
    fromClubId: seller.id, fromClubName: seller.name, toClubId: buyer.id, toClubName: buyer.name, fee: 10_000_000, date: "01 Jul" };
  assert.ok(seller.board?.length && buyer.board?.length);
  reviewClubBoardTransfer(seller, transfer, 85, true, "2026-07-01");
  reviewClubBoardTransfer(buyer, transfer, 85, false, "2026-07-01");
  for (const club of [seller, buyer]) {
    assert.equal(Object.keys(club.boardMemberSentiment ?? {}).length, club.board!.length);
    assert.ok(Object.values(club.boardMemberSentiment!).every(s => s.fixtureId === "board-transfer:review-test" && s.confidence >= 0 && s.confidence <= 100));
    const before = JSON.stringify([club.boardTrust, club.boardMemberSentiment]);
    reviewClubBoardTransfer(club, transfer, 85, true, "2026-07-02");
    assert.equal(JSON.stringify([club.boardTrust, club.boardMemberSentiment]), before);
    reviewClubBoardTransfer(club, { ...transfer, id: "second-review" }, 70, false, "2026-07-02");
    const afterSecond = JSON.stringify([club.boardTrust, club.boardMemberSentiment]);
    reviewClubBoardTransfer(club, transfer, 85, true, "2026-07-03");
    assert.equal(JSON.stringify([club.boardTrust, club.boardMemberSentiment]), afterSecond);
  }
});
