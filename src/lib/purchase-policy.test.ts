import test from "node:test";
import assert from "node:assert/strict";
import { requiresPurchaseVerification } from "./purchase-policy";

test("production requires checkout unless explicitly configured as a free preview", () => {
  assert.equal(requiresPurchaseVerification({ NODE_ENV: "production" }, false), true);
  assert.equal(requiresPurchaseVerification({ NODE_ENV: "production", CLUB_FREE_PREVIEW: "1" }, false), false);
  assert.equal(requiresPurchaseVerification({ NODE_ENV: "development" }, false), false);
});

test("configured or explicitly required purchases remain enforced", () => {
  assert.equal(requiresPurchaseVerification({ NODE_ENV: "production" }, true), true);
  assert.equal(requiresPurchaseVerification({ NODE_ENV: "production", CLUB_REQUIRE_PURCHASES: "1" }, false), true);
});
