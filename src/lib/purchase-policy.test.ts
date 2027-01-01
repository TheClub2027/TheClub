import test from "node:test";
import assert from "node:assert/strict";
import { requiresPurchaseVerification } from "./purchase-policy";

test("game access is free by default in production and development", () => {
  assert.equal(requiresPurchaseVerification({ NODE_ENV: "production" }, false), false);
  assert.equal(requiresPurchaseVerification({ NODE_ENV: "production", CLUB_FREE_PREVIEW: "1" }, false), false);
  assert.equal(requiresPurchaseVerification({ NODE_ENV: "development" }, false), false);
});

test("payments require explicit activation", () => {
  assert.equal(requiresPurchaseVerification({ NODE_ENV: "production" }, true), false);
  assert.equal(requiresPurchaseVerification({ CLUB_REQUIRE_PURCHASES: "1" }, false), false);
  assert.equal(requiresPurchaseVerification({ CLUB_ENABLE_PAYMENTS: "1" }, true), true);
  assert.equal(requiresPurchaseVerification({ CLUB_ENABLE_PAYMENTS: "1", CLUB_REQUIRE_PURCHASES: "1" }, false), true);
});
