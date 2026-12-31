import test from "node:test";
import assert from "node:assert/strict";
import { GAME_TAB_SESSION_KEY, readGameTabCareerId, readGameTabSession, writeGameTabSession } from "./game-tab-session";
test("tab recovery restores only a valid view of the same career", () => {
  const data = new Map<string, string>();
  const storage = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => { data.set(k,v); }, removeItem: (k: string) => { data.delete(k); } };
  writeGameTabSession(storage, "career", "stadium");
  assert.equal(readGameTabCareerId(storage, ["stadium"]), "career");
  assert.equal(readGameTabCareerId(storage, ["overview"]), null);
  assert.equal(readGameTabSession(storage, "career", ["stadium"]), "stadium");
  assert.equal(readGameTabSession(storage, "other", ["stadium"]), null);
  assert.equal(readGameTabSession(storage, "career", ["overview"]), null);
  writeGameTabSession(storage, null);
  assert.equal(readGameTabSession(storage, "career", ["stadium"]), null);
  data.set(GAME_TAB_SESSION_KEY, '{"careerId":42,"view":"stadium"}');
  assert.equal(readGameTabCareerId(storage, ["stadium"]), null);
  data.set(GAME_TAB_SESSION_KEY, "invalid JSON");
  assert.equal(readGameTabCareerId(storage, ["stadium"]), null);
});
