import test from "node:test";
import assert from "node:assert/strict";
import { strToU8, unzipSync, zipSync } from "fflate";
import type { DatabasePack } from "./database-packs";
import { exportDatabaseArchive, importDatabaseArchive, parseDatabaseArchiveFiles, parsePackCsv } from "./database-pack-archive";

const pack: DatabasePack = {
  format: "the-club-database-pack", version: 1, name: "Test", creator: "Editor", description: "",
  clubs: [{ id: "A", name: "Amber Town", shortName: "AMB", city: "Amber", country: "England",
    region: "North", colors: ["#123456", "#abcdef"], reputation: 50, targetPosition: 12 }],
  players: [{ id: "P", name: "Alex Reed", age: 22, position: "GK", overall: 60, potential: 75, wage: 500, contractYears: 2, clubId: "A" }],
};

test("portable archives round-trip validated records", () => {
  const restored = importDatabaseArchive(exportDatabaseArchive(pack));
  assert.deepEqual(restored, { ...pack, staff: [], competitions: {} });
});

test("archives reject unexpected paths, missing files and unsupported versions", () => {
  const entries = unzipSync(exportDatabaseArchive(pack));
  assert.throws(() => importDatabaseArchive(zipSync({ ...entries, "../outside.json": strToU8("{}") })), /Unexpected/);
  delete entries["players.json"];
  assert.throws(() => importDatabaseArchive(zipSync(entries)), /Missing/);
  entries["manifest.json"] = strToU8('{"format":"the-club-database-archive","version":9}');
  assert.throws(() => importDatabaseArchive(zipSync(entries)), /Unsupported/);
});

test("folders accept CSV tables with quoted names and reject ambiguous files", () => {
  const entries = unzipSync(exportDatabaseArchive(pack));
  delete entries["players.json"];
  entries["players.csv"] = strToU8('id,name,age,position,overall,potential,wage,contractYears,clubId\r\nP,"Reed, Alex",22,GK,60,75,500,2,A');
  assert.equal(parseDatabaseArchiveFiles(entries).players[0].name, "Reed, Alex");
  assert.throws(() => parsePackCsv('name,name\nx,y'), /headings/);
  assert.throws(() => parsePackCsv('name\n"unfinished'), /Unclosed/);
  entries["players.json"] = strToU8("[]");
  assert.throws(() => parseDatabaseArchiveFiles(entries), /one format/);
});
