import ts from "typescript";
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";

// Run the large game suite in independently recoverable groups.
const source = ts.createSourceFile("game.test.ts", readFileSync("src/lib/game.test.ts", "utf8"), ts.ScriptTarget.Latest, true);
const names = source.statements.filter(s => ts.isExpressionStatement(s) && ts.isCallExpression(s.expression)
  && s.expression.expression.getText(source) === "test" && ts.isStringLiteral(s.expression.arguments[0]))
  .map(s => s.expression.arguments[0].text);
const size = 12;
const checkpoint = "reports/game-regression-batches.json";
const hash = createHash("sha256");
for (const file of readdirSync("src/lib", { recursive: true }).filter(file => typeof file === "string" && /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file)).sort()) {
  hash.update(file).update(readFileSync(`src/lib/${file}`));
}
// Changes to one test should invalidate its batch only. Shared imports and
// helpers still invalidate every batch, as do changes to production code.
const statements = source.statements.filter(s => !(ts.isExpressionStatement(s) && ts.isCallExpression(s.expression)
  && s.expression.expression.getText(source) === "test" && ts.isStringLiteral(s.expression.arguments[0])));
for (const statement of statements) hash.update(statement.getText(source));
const fingerprint = hash.digest("hex");
const previous = existsSync(checkpoint) ? JSON.parse(readFileSync(checkpoint, "utf8")) : null;
const state = previous?.fingerprint === fingerprint && previous.groups ? previous : { fingerprint, groups: {}, passed: [], failed: [] };
const tests = source.statements.filter(s => ts.isExpressionStatement(s) && ts.isCallExpression(s.expression)
  && s.expression.expression.getText(source) === "test" && ts.isStringLiteral(s.expression.arguments[0]));
for (let start = 0; start < names.length; start += size) {
  const digest = createHash("sha256").update(tests.slice(start, start + size).map(s => s.getText(source)).join("\n")).digest("hex");
  if (state.groups[start] !== digest) {
    state.passed = state.passed.filter(n => n !== start);
    state.failed = state.failed.filter(n => n !== start);
    delete state.groups[start];
  }
}
const escape = value => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const from = Number(process.argv[2] ?? 0);
const through = Number(process.argv[3] ?? names.length);
for (let start = 0; start < names.length; start += size) {
  if (start < from || start >= through) continue;
  if (state.passed.includes(start)) continue;
  const group = names.slice(start, start + size);
  const pattern = "^(?:" + group.map(escape).join("|") + ")$";
  const result = spawnSync(process.execPath, ["--import", "tsx", "--test", "--test-name-pattern", pattern, "src/lib/game.test.ts"],
    { encoding: "utf8", maxBuffer: 32 * 1024 * 1024 });
  const output = (result.stdout ?? "") + (result.stderr ?? "");
  writeFileSync(`reports/game-regression-${start}.log`, output);
  const passes = (output.match(/^[✔✓] /gm) ?? []).length;
  const ok = result.status === 0 && passes === group.length;
  if (ok) {
    state.passed.push(start); state.failed = state.failed.filter(n => n !== start);
    state.groups[start] = createHash("sha256").update(tests.slice(start, start + size).map(s => s.getText(source)).join("\n")).digest("hex");
  }
  else if (!state.failed.includes(start)) state.failed.push(start);
  writeFileSync(checkpoint, JSON.stringify(state, null, 2));
  console.log(JSON.stringify({ start, count: group.length, passes, status: result.status, ok }));
  // Stop at the first failing group so it can be investigated before further work.
  if (!ok && process.env.CLUB_REGRESSION_CONTINUE !== "1") break;
}
if (state.failed.length) process.exitCode = 1;
