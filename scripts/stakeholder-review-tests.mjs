import { readdirSync, openSync, closeSync } from "node:fs";
import { spawnSync } from "node:child_process";
const files = readdirSync("src/lib").filter(f => /\.test\.tsx?$/.test(f) && f !== "game.test.ts").map(f => `src/lib/${f}`);
const log = openSync("reports/stakeholder-review-tests.log", "w");
const result = spawnSync(process.execPath, ["--import", "tsx", "--test", "--test-concurrency=3", ...files], { stdio: ["ignore", log, log] });
closeSync(log);
console.log(JSON.stringify({ files: files.length, status: result.status, error: result.error?.message }));
process.exitCode = result.status ?? 1;
