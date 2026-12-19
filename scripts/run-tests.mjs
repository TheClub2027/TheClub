import { readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

// Discover tests on every platform and limit concurrency for the large career fixtures.
const root = fileURLToPath(new URL("..", import.meta.url));
const files = readdirSync(join(root, "src/lib"))
  .filter(name => /\.test\.tsx?$/.test(name)).sort().map(name => `src/lib/${name}`);
if (!files.length) throw new Error("No game tests found");
const result = spawnSync(process.execPath, ["--import", "tsx", "--test", "--test-concurrency=1", ...files], {
  cwd: root, stdio: "inherit", env: process.env,
});
if (result.error) throw result.error;
process.exit(result.status ?? 1);
