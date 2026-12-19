import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, getClub, getClubArchiveProfile, getScoutingBudget, setScoutingBudget, getSquadNumbers, setSquadNumber, confirmSquadNumbers, canChangeSquadNumbers } from "./game";
import { ENGLISH_CLUB_SEEDS } from "./league-pyramid";
import { WORLD_CLUB_SEEDS } from "./world-leagues";
import { getWorldSquadDepth, listWorldPlayersForClub } from "./world-database";

test("scouting allocation moves funds in both directions without creating money", () => {
  const career = createCareer("Planning QA", "WPR");
  const club = getClub(career);
  const total = club.transferBudget + getScoutingBudget(career);
  const funded = setScoutingBudget(career, Math.min(total, getScoutingBudget(career) + 10000));
  assert.equal(getClub(funded).transferBudget + getScoutingBudget(funded), total);
  const released = setScoutingBudget(funded, 0);
  assert.equal(getClub(released).transferBudget, total);
  assert.equal(getScoutingBudget(released), 0);
  assert.equal(setScoutingBudget(career, NaN), career);
});

test("squad numbers swap and confirmation is cleared after an edit", () => {
  const career = createCareer("Numbers QA", "WPR");
  const entries = Object.entries(getSquadNumbers(career));
  assert.ok(entries.length >= 2);
  const confirmed = confirmSquadNumbers(career);
  const swapped = setSquadNumber(confirmed, entries[0][0], entries[1][1]);
  assert.equal(getSquadNumbers(swapped)[entries[0][0]], entries[1][1]);
  assert.equal(getSquadNumbers(swapped)[entries[1][0]], entries[0][1]);
  assert.equal(swapped.confirmedSquadNumbersSeason, undefined);
  assert.equal(canChangeSquadNumbers(swapped), true);
});

test("directory grounds and squads retain their own club identity", () => {
  const career = createCareer("Ground QA", "WPR");
  const clubs = [...ENGLISH_CLUB_SEEDS, ...WORLD_CLUB_SEEDS];
  const outside = clubs.filter(club => !career.clubs.some(saved => saved.id === club.short));
  const grounds = outside.slice(0, 20).map(club => getClubArchiveProfile(career, club.short));
  assert.equal(new Set(grounds.map(club => club.stadium.name)).size, grounds.length);
  assert.ok(new Set(grounds.map(club => club.stadium.architecture)).size > 1);
  for (const club of [clubs[0], clubs.at(-1)!]) {
    const first = listWorldPlayersForClub(club.short, "First team", "", 0, 40);
    const reserves = listWorldPlayersForClub(club.short, "Reserve team", "", 0, 40);
    assert.ok(first.total >= 24 && first.total <= 25);
    assert.ok(reserves.total >= 10 && reserves.total <= 20);
  }
  assert.ok(getWorldSquadDepth().reserveMinimum >= 10);
});
