import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, getClub, getLeadershipDynamics } from "./game";

test("leadership and relationships use the actual selected players for either club", () => {
  const career = createCareer("Leadership selection QA", "WPR");
  const club = career.clubs.find(item => item.id !== career.clubId)!;
  const players = career.players.filter(player => player.clubId === club.id && player.age >= 16);
  const [first, second, third] = players;
  club.captainId = first.id;
  club.viceCaptainId = undefined;
  club.dressingRoomTension = 0;
  career.playerRelationships = [{ playerId: first.id, linkedPlayerId: second.id, type: "Friend", strength: 100 }];
  const together = getLeadershipDynamics(career, club.id, undefined, [first.id, second.id]);
  const apart = getLeadershipDynamics(career, club.id, undefined, [second.id, third.id]);
  assert.equal(together.connections.length, 1);
  assert.equal(apart.connections.length, 0);
  assert.ok(together.matchImpact > apart.matchImpact);
  const managedClub = getClub(career);
  assert.equal(getLeadershipDynamics(career, managedClub.id, undefined, []).connections.length, 0);
});
