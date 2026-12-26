import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readSoakCheckpoint, writeSoakCheckpoint } from "../../scripts/soak-checkpoint";

test("checkpoint generations recover from a damaged latest file", () => {
  const dir = mkdtempSync(join(tmpdir(), "club-soak-"));
  const path = join(dir, "career.json");
  try {
    writeFileSync(path, JSON.stringify({ event: 0 }));
    writeSoakCheckpoint(path, { event: 1 });
    writeSoakCheckpoint(path, { event: 2 });
    const files = readdirSync(dir).filter(n => n.includes(".generation-")).sort();
    writeFileSync(join(dir, files.at(-1)!), "{");
    assert.deepEqual(readSoakCheckpoint(path), { event: 1 });
    writeSoakCheckpoint(path, { event: 3 });
    assert.deepEqual(readSoakCheckpoint(path), { event: 3 });
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
