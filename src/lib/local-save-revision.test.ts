import test from "node:test";
import assert from "node:assert/strict";
import { canWriteLocalRevision } from "./local-save-revision";

test("local saves accept new careers and matching legacy or current revisions", () => {
  assert.equal(canWriteLocalRevision(undefined, undefined), true);
  assert.equal(canWriteLocalRevision(0, 0), true);
  assert.equal(canWriteLocalRevision(12, 12), true);
});

test("local saves reject stale, deleted and unopened careers", () => {
  assert.equal(canWriteLocalRevision(13, 12), false);
  assert.equal(canWriteLocalRevision(0, undefined), false);
  assert.equal(canWriteLocalRevision(undefined, 12), false);
});
