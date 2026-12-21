import test from "node:test";
import assert from "node:assert/strict";
import { createOwnershipCareer } from "./game";
import { getOwnerBusiness, getOwnershipBrief } from "./owner-business";

test("board briefing identifies liquidity and contract risks for the selected club", () => {
  const career = createOwnershipCareer("Briefing Test", "WPR");
  const id = career.clubId;
  const club = career.clubs.find(c => c.id === id)!;
  const business = getOwnerBusiness(career,id)!;
  club.balance = 0;
  business.executives[0].endSeason = career.season;
  career.ownershipCareer!.business ??= { clubs: {}, inbox: [] };
  career.ownershipCareer!.business.clubs[id] = business;
  const brief = getOwnershipBrief(career,id);
  assert.ok(brief.some(item => item.level === "Urgent" && item.title.includes("Cash reserve")));
  assert.ok(brief.some(item => item.section === "Executive Team"));
  assert.equal(getOwnershipBrief(career,"missing-club").length,0);
});
