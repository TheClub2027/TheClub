import test from "node:test";
import assert from "node:assert/strict";
import { requiresPurchaseVerification } from "./purchase-policy";

test("production fails closed without billing configuration", () => {
  assert.equal(requiresPurchaseVerification({ NODE_ENV: "production" }, false), true);
  assert.equal(requiresPurchaseVerification({ NODE_ENV: "production", CLUB_REQUIRE_PURCHASES: "0" }, false), true);
});

test("free previews require explicit opt-in and cannot override configured billing", () => {
  const preview = { NODE_ENV: "production", CLUB_FREE_PREVIEW: "1" };
  assert.equal(requiresPurchaseVerification(preview, false), false);
  assert.equal(requiresPurchaseVerification(preview, true), true);
  assert.equal(requiresPurchaseVerification({ ...preview, CLUB_REQUIRE_PURCHASES: "1" }, false), true);
  assert.equal(requiresPurchaseVerification({ NODE_ENV: "development" }, false), false);
});
