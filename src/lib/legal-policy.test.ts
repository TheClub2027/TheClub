import test from "node:test";
import assert from "node:assert/strict";
import { LEGAL_VERSION, isRefundReason, validDigitalConsent } from "./legal-policy";

test("immediate supply requires both explicit acknowledgements and current terms", () => {
  const consent = { immediateSupply: true, cancellationAcknowledged: true, version: LEGAL_VERSION };
  assert.equal(validDigitalConsent(consent), true);
  assert.equal(validDigitalConsent({ ...consent, immediateSupply: false }), false);
  assert.equal(validDigitalConsent({ ...consent, cancellationAcknowledged: false }), false);
  assert.equal(validDigitalConsent({ ...consent, version: "old" }), false);
  assert.equal(validDigitalConsent(null), false);
});

test("refund requests accept only supported reasons", () => {
  assert.equal(isRefundReason("Faulty or inaccessible content"), true);
  assert.equal(isRefundReason("Cancel within 14 days"), true);
  assert.equal(isRefundReason("refund all"), false);
});
