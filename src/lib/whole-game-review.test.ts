import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, getClub } from "./game";
import { getEditorChanges, validateEditorChanges } from "./editor-review";
import { getSupportDiagnostics } from "./support-diagnostics";
import { getWorkspaceInsight } from "./workspace-insights";
import { getWorkspaceEvidence } from "./workspace-evidence";

test("club lookups and workspace evidence leave legacy records unchanged", () => {
  const c = createCareer("Review QA", "WPR");
  const club = c.clubs.find(x => x.id === c.clubId)!;
  club.name = "  Westport   Rangers  ";
  const before = structuredClone(c);
  assert.ok(getClub(c).name.trim());
  assert.equal(getClub(c), club, "lookups return the canonical record for commands");
  getWorkspaceInsight(c, "overview");
  getWorkspaceEvidence(c, "overview");
  assert.deepEqual(c, before);
});

test("editor review detects changes and rejects invalid club names", () => {
  const c = createCareer("Editor QA", "WPR");
  const next = { ...c, clubs: c.clubs.map(x => x.id === c.clubId ? { ...x, name: "New name", balance: 123 } : x) };
  const changes = getEditorChanges(c, next);
  assert.ok(changes.some(x => x.field === "name" && x.after === "New name"));
  assert.ok(changes.some(x => x.field === "balance" && x.after === "123"));
  assert.deepEqual(validateEditorChanges(next), []);
  const invalid = { ...next, clubs: next.clubs.map(x => x.id === c.clubId ? { ...x, name: " " } : x) };
  assert.ok(validateEditorChanges(invalid).length);
});

test("support diagnostics exclude personal and account records", () => {
  const c = createCareer("Private Manager", "WPR");
  const diagnostic = getSupportDiagnostics(c, "squad");
  assert.equal(diagnostic.workspace, "squad");
  assert.equal(diagnostic.records.players, c.players.length);
  assert.ok(!JSON.stringify(diagnostic).includes("Private Manager"));
  assert.equal(getSupportDiagnostics(c, "private@example.com").workspace, "unknown");
});
