import assert from "node:assert/strict";
import { spawn } from "node:child_process";

// Run after building. Isolate billing configuration so no external service is used.
const port = process.env.CLUB_SMOKE_PORT || "3219";
const base = `http://127.0.0.1:${port}`;
const environment = { ...process.env, NODE_ENV: "production" };
for (const key of ["CLUB_FREE_PREVIEW", "CLUB_REQUIRE_PURCHASES", "STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET", "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY", "SUPABASE_SERVICE_ROLE_KEY", "NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "CLUB_PUBLIC_ORIGIN"]) environment[key] = "";

async function checkDeployment(requirePurchases, freePreview = false) {
  const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", port], {
    env: { ...environment, CLUB_REQUIRE_PURCHASES: requirePurchases ? "1" : "", CLUB_FREE_PREVIEW: freePreview ? "1" : "" }, stdio: ["ignore", "pipe", "pipe"], windowsHide: true,
  });
  let output = "";
  server.stdout.on("data", chunk => { output += chunk; });
  server.stderr.on("data", chunk => { output += chunk; });
  const exited = new Promise(resolve => server.once("exit", resolve));
  try {
    let ready = false;
    for (let attempt = 0; attempt < 60; attempt++) {
      if (server.exitCode !== null) throw new Error(`Server exited: ${output}`);
      try { ready = (await fetch(base, { signal: AbortSignal.timeout(1000) })).ok; } catch { /* starting */ }
      if (ready) break;
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    assert.ok(ready, `Server failed to start: ${output}`);
    for (const path of ["/", "/help", "/legal/terms", "/legal/privacy", "/legal/refunds"]) {
      const response = await fetch(base + path);
      assert.equal(response.status, 200, path);
      assert.ok((await response.text()).length > 500, path);
    }
    const access = await fetch(base + "/api/billing/access");
    assert.equal(access.status, freePreview && !requirePurchases ? 200 : 503);
    if (freePreview && !requirePurchases) assert.deepEqual(await access.json(), { enabled: false, products: [] });
    assert.equal((await fetch(base + "/api/billing/checkout", { method: "POST" })).status, 503);
    assert.equal((await fetch(base + "/api/account/session", { method: "POST",
      headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "release" }) })).status, 503);
  } finally {
    server.kill();
    await exited;
  }
}

await checkDeployment(false, true);
await checkDeployment(false);
await checkDeployment(true);
console.log("Release smoke checks passed for unconfigured and enforced purchase access.");
