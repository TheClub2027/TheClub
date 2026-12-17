import test from "node:test";
import assert from "node:assert/strict";
import { CloudCareerConflictError, writeWithCloudRevision } from "./cloud-revision";
import { serializeCareerWrite } from "./career-save-queue";

test("two devices cannot overwrite a newer career revision", async () => {
  let stored: { revision: string; value: string } | null = null;
  const writer = (value: string) => ({
    insert: async (revision: string) => {
      if (stored) return null;
      return stored = { revision, value };
    },
    update: async (expected: string, revision: string) => {
      if (!stored || stored.revision !== expected) return null;
      return stored = { revision, value };
    },
  });
  const first = await writeWithCloudRevision(undefined, writer("initial"), 1000);
  const second = await writeWithCloudRevision(first.revision, writer("phone"), 1000);
  assert.notEqual(first.revision, second.revision);
  await assert.rejects(writeWithCloudRevision(first.revision, writer("desktop"), 1000), CloudCareerConflictError);
  await assert.rejects(writeWithCloudRevision(undefined, writer("new duplicate"), 1000), CloudCareerConflictError);
  assert.equal(stored!.value, "phone");
  const resolved = await writeWithCloudRevision(second.revision, writer("chosen version"), 1000);
  assert.equal(resolved.value, "chosen version");
});

test("queued writes read the latest revision after the preceding write", async () => {
  let revision = "1970-01-01T00:00:01.000Z";
  let value = "";
  const write = (next: string) => serializeCareerWrite("revision-test", async () => {
    const saved = await writeWithCloudRevision(revision, {
      insert: async () => null,
      update: async (expected, updated) => {
        if (expected !== revision) return null;
        revision = updated;
        value = next;
        return updated;
      },
    }, 1000);
    return saved;
  });
  await Promise.all([write("older"), write("newer")]);
  assert.equal(value, "newer");
});
