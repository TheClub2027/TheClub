import test from "node:test";
import assert from "node:assert/strict";
import { getStorageHealth } from "./storage-health";

test("storage protection is requested only on user action", async () => {
  let requests = 0;
  const storage = { persisted: async () => false, persist: async () => { requests++; return true; },
    estimate: async () => ({ usage: 100, quota: 1000 }) };
  assert.deepEqual(await getStorageHealth(storage), { protection: "temporary", usage: 100, quota: 1000 });
  assert.equal(requests, 0);
  assert.equal((await getStorageHealth(storage, true)).protection, "protected");
  assert.equal(requests, 1);
});

test("unsupported or denied storage remains usable with backup guidance", async () => {
  assert.equal((await getStorageHealth()).protection, "unsupported");
  assert.equal((await getStorageHealth({ persisted: async () => { throw Error("denied"); } })).protection, "unavailable");
  assert.equal((await getStorageHealth({ persisted: async () => false, persist: async () => false }, true)).protection, "temporary");
});
