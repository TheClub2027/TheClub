import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync, renameSync } from "node:fs";
import { dirname, resolve } from "node:path";

const count = Number(process.argv[2] ?? 100);
const output = resolve(process.argv[3] ?? "reports/tc002-career-checkpoint.json");
assert.ok(Number.isInteger(count) && count >= 1 && count <= 100);
mkdirSync(dirname(output), { recursive: true });
type Sample = { sample: number; seed: number; leagueId: string; [key: string]: unknown };
type Checkpoint = { version: 1; samples: Sample[]; failures: { sample: number; seed: number; error: string }[] };
const checkpoint: Checkpoint = existsSync(output)
  ? JSON.parse(readFileSync(output, "utf8"))
  : { version: 1, samples: [], failures: [] };
assert.equal(checkpoint.version, 1);
for (const row of checkpoint.samples) {
  assert.ok(Number.isInteger(row.sample) && row.sample >= 1 && row.sample <= 100);
  assert.equal(row.seed, 11_000_000 + (row.sample - 1) * 100);
}
assert.equal(new Set(checkpoint.samples.map(row => row.sample)).size, checkpoint.samples.length);
const save = () => {
  writeFileSync(output + ".tmp", JSON.stringify(checkpoint, null, 2));
  renameSync(output + ".tmp", output);
};
async function runSample(offset: number): Promise<Sample> {
  return await new Promise((resolveSample, reject) => {
    const child = spawn(process.execPath, ["--max-old-space-size=4096", "--import", "tsx", "scripts/manager-career-calibration.ts", "1", String(offset)], { stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "", stderr = "";
    child.stdout.on("data", chunk => { stdout += chunk; });
    child.stderr.on("data", chunk => { stderr = (stderr + chunk).slice(-12000); });
    child.on("error", reject);
    child.on("close", code => {
      if (code !== 0) { reject(new Error("exit " + code + " " + stderr)); return; }
      try {
        const report = JSON.parse(stdout);
        assert.equal(report.samples.length, 1);
        assert.equal(report.samples[0].sample, offset + 1);
        resolveSample(report.samples[0]);
      } catch (error) { reject(error); }
    });
  });
}
async function main() {
  for (let offset = 0; offset < count; offset++) {
    if (checkpoint.samples.some(row => row.sample === offset + 1 && row.leagueDistributions)) continue;
    try {
      const sample = await runSample(offset);
      checkpoint.samples = checkpoint.samples.filter(row => row.sample !== offset + 1);
      checkpoint.samples.push(sample);
      checkpoint.samples.sort((a, b) => a.sample - b.sample);
      checkpoint.failures = checkpoint.failures.filter(failure => failure.sample !== offset + 1);
      save();
      console.error("Completed career " + (offset + 1) + "/" + count + " seed " + sample.seed);
    } catch (error) {
      checkpoint.failures.push({ sample: offset + 1, seed: 11_000_000 + offset * 100, error: String(error) });
      save();
      console.error("Failed career " + (offset + 1) + " " + String(error));
      process.exitCode = 1;
    }
  }
  console.log(JSON.stringify({ completed: checkpoint.samples.length, requested: count, failures: checkpoint.failures.length, checkpoint: output }));
}
main().catch(error => { console.error(error); process.exitCode = 1; });
