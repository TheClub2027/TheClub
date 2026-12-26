import assert from "node:assert/strict";
import { createCareer } from "../src/lib/game";
import { createDatabasePack, parseDatabasePack } from "../src/lib/database-packs";
const career = createCareer("Pack validation", "WPR");
const pack = createDatabasePack(career, career.clubs.map(c => c.id), { name: "World", creator: "Test", description: "" });
const parsed = parseDatabasePack(JSON.parse(JSON.stringify(pack)));
assert.equal(parsed.clubs.length, career.clubs.length);
assert.equal(parsed.players.length, career.players.filter(p => p.clubId && career.clubs.some(c => c.id === p.clubId)).length);
console.log(JSON.stringify({ clubs: parsed.clubs.length, players: parsed.players.length, valid: true }));
