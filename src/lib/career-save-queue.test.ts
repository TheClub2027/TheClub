import assert from "node:assert/strict";
import test from "node:test";
import { serializeCareerWrite } from "./career-save-queue";

function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => { resolve = done; });
  return { promise, resolve };
}

test("career save queue writes in call order even when the first write is slow", async () => {
  const firstWrite = deferred();
  const calls: string[] = [];
  const first = serializeCareerWrite("career-a", async () => {
    calls.push("first-start");
    await firstWrite.promise;
    calls.push("first-finish");
    return 1;
  });
  const second = serializeCareerWrite("career-a", async () => {
    calls.push("second");
    return 2;
  });

  await Promise.resolve();
  assert.deepEqual(calls, ["first-start"]);
  firstWrite.resolve();
  assert.deepEqual(await Promise.all([first, second]), [1, 2]);
  assert.deepEqual(calls, ["first-start", "first-finish", "second"]);
});

test("a failed career save does not block later writes or another career", async () => {
  const calls: string[] = [];
  const failed = serializeCareerWrite("career-b", async () => {
    calls.push("failed");
    throw new Error("offline");
  });
  const next = serializeCareerWrite("career-b", async () => {
    calls.push("next");
    return "saved";
  });
  const independent = serializeCareerWrite("career-c", async () => {
    calls.push("independent");
    return "other save";
  });

  await assert.rejects(failed, /offline/);
  assert.equal(await next, "saved");
  assert.equal(await independent, "other save");
  assert.deepEqual(calls, ["failed", "independent", "next"]);
});
