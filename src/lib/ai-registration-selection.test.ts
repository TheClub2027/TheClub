import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, getAIManagerStartingXI } from "./game";
import { isRegisteredForLeague, registrationContext } from "./season-planning";

test("AI league selections respect confirmed senior lists and exclude reserve players", () => {
  const career = createCareer("AI registration audit", "WPR");
  const club = career.clubs.find(c => c.country === "England" && c.id !== career.clubId)!;
  const roster = career.players.filter(p => p.clubId === club.id);
  const base = { ...career, clubId: club.id };
  const context = registrationContext(base, roster);
  const permitted = [...context.senior].sort((a,b) => b.overall - a.overall).slice(0, 12).map(p => p.id);
  const plan = { season: career.season, clubId: club.id, playerIds: permitted };
  const world = { ...career, registrationPlansByClub: { ...career.registrationPlansByClub, [club.id]: plan } };
  const registered = registrationContext({ ...world, clubId: club.id }, roster);
  const selected = getAIManagerStartingXI(world, club.id, new Map([[club.id, roster]]), "league");
  assert.ok(selected.length > 0);
  assert.ok(selected.every(p => isRegisteredForLeague(p, registered)));
  assert.ok(selected.every(p => !p.squadLevel || p.squadLevel === "First team"));
});
