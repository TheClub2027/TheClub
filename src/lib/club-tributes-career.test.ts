import test from "node:test";
import assert from "node:assert/strict";
import { awardClubTribute, createCareer, getClub, getClubArchive } from "./game";

test("club recognition spends once, persists in the archive and updates the chosen stand", () => {
  const career = createCareer("Jamie Taylor", "WPR");
  const club = getClub(career);
  const player = career.players.find(item => item.clubId === club.id)!;
  player.retired = true;
  player.clubHistory = [{ clubId: club.id, clubName: club.name, country: club.country, fromSeason: 1, toSeason: 1,
    squadLevel: "First team", appearances: 160, goals: 30, assists: 10, cleanSheets: 0 }];
  const before = club.balance;
  const next = awardClubTribute(career, player.id, "Stand naming", undefined, "west");
  assert.notEqual(next, career);
  assert.equal(getClub(next).balance, before - 18000);
  assert.equal(getClub(next).stadium.standNames?.west, `${player.name} Stand`);
  assert.equal(getClubArchive(next).tributes[0].playerId, player.id);
  assert.equal(awardClubTribute(next, player.id, "Stand naming", undefined, "west"), next);
  assert.equal(club.balance, before);
});

test("testimonial requires an available opponent and schedules a real fixture", () => {
  const career = createCareer("Jamie Taylor", "WPR");
  const club = getClub(career);
  const player = career.players.find(item => item.clubId === club.id)!;
  player.clubHistory = [{ clubId: club.id, clubName: club.name, country: club.country, fromSeason: 1, toSeason: null,
    squadLevel: "First team", appearances: 105, goals: 0, assists: 0, cleanSheets: 0 }];
  const opponent = career.clubs.find(item => item.id !== club.id && item.country === club.country)!;
  assert.equal(awardClubTribute(career, player.id, "Testimonial match", club.id), career);
  const next = awardClubTribute(career, player.id, "Testimonial match", opponent.id);
  const tribute = next.clubTributes?.[0];
  assert.ok(tribute?.fixtureId);
  assert.equal(next.fixtures.find(fixture => fixture.id === tribute.fixtureId)?.competitionName, `${player.name} Testimonial`);
});
