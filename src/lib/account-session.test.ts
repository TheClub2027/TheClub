import test from "node:test";
import assert from "node:assert/strict";
import { verifiedTokenSessionId } from "./account-session";

test("session claim extraction accepts only UUID-shaped session IDs", () => {
  const token = (value: unknown) => "header." + Buffer.from(JSON.stringify(value)).toString("base64url") + ".signature";
  const id = "12345678-1234-1234-1234-123456789abc";
  assert.equal(verifiedTokenSessionId(token({ session_id: id })), id);
  for (const value of [null, 1, "bad", "../other"]) assert.equal(verifiedTokenSessionId(token({ session_id: value })), null);
  assert.equal(verifiedTokenSessionId("invalid"), null);
});
