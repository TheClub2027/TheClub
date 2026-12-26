import { readdirSync, readFileSync, statSync, unlinkSync, writeFileSync, renameSync } from "node:fs";
import { dirname, basename, join } from "node:path";
import { randomUUID } from "node:crypto";

// Each checkpoint gets a new filename. Windows sync clients can hold the
// previous file open, so replacing that file can fail for extended periods.
function generations(path: string) {
  const dir = dirname(path), prefix = basename(path) + ".generation-";
  try {
    return readdirSync(dir).filter(name => name.startsWith(prefix) && name.endsWith(".json"))
      .map(name => join(dir, name)).sort().reverse();
  } catch { return []; }
}

export function readSoakCheckpoint<T>(path: string): T {
  for (const file of [...generations(path), path]) {
    try { return JSON.parse(readFileSync(file, "utf8")) as T; }
    catch { /* Try the previous complete checkpoint. */ }
  }
  throw new Error("No readable soak checkpoint at " + path);
}

export function writeSoakCheckpoint(path: string, value: unknown) {
  const file = path + ".generation-" + String(Date.now()).padStart(16, "0") + "-" + randomUUID() + ".json";
  const temporary = file + ".tmp";
  writeFileSync(temporary, JSON.stringify(value));
  renameSync(temporary, file);
  // Retain two completed generations for recovery. A locked old generation
  // can safely remain until the next checkpoint.
  for (const old of generations(path).slice(2)) {
    try { unlinkSync(old); } catch { /* Locked by a sync client. */ }
  }
}
