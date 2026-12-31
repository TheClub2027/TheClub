import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const port = 9347;
const origin = process.env.CLUB_REVIEW_ORIGIN || "http://127.0.0.1:3242";
const server = process.env.CLUB_REVIEW_ORIGIN ? null : spawn(process.execPath, [
  "node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "3242"
], { env: { ...process.env, CLUB_FREE_PREVIEW: "1" }, windowsHide: true, stdio: "ignore" });
const chrome = spawn(process.env.CLUB_CHROME_PATH || "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", [
  "--headless=new", "--no-sandbox", "--disable-gpu", "--no-first-run",
  `--remote-debugging-port=${port}`, `--user-data-dir=${join(tmpdir(), "club-compact-" + process.pid)}`
], { windowsHide: true, stdio: "ignore" });
let socket, seq = 0;
const pending = new Map();
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
async function send(method, params = {}) {
  const id = ++seq;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
}
async function evaluate(expression) {
  const result = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) throw Error(result.exceptionDetails.text);
  return result.result.value;
}
async function until(test) {
  for (let i = 0; i < 120; i++) { if (await test()) return; await pause(500); }
  throw Error("Timed out waiting for page");
}
async function click(text) {
  const ok = await evaluate(`(() => {const b=[...document.querySelectorAll('button')].find(b=>b.innerText.trim().includes(${JSON.stringify(text)})); if(!b)return false; b.click();return true})()`);
  if (!ok) throw Error("Button missing: " + text);
}
try {
  await until(async () => { try { return (await fetch(origin)).ok; } catch { return false; } });
  await until(async () => { try { return (await fetch(`http://127.0.0.1:${port}/json/list`)).ok; } catch { return false; } });
  const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  socket = new WebSocket(targets.find(t => t.type === "page").webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  socket.onmessage = event => {
    const msg = JSON.parse(event.data), entry = pending.get(msg.id);
    if (!entry) return;
    pending.delete(msg.id);
    if (msg.error) entry.reject(Error(msg.error.message)); else entry.resolve(msg.result);
  };
  await send("Page.enable");
  await mkdir("reports/compact-review", { recursive: true });
  for (const [device, width, height] of [["desktop",1440,900],["laptop",1024,768],["mobile",390,844]]) {
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: device === "mobile" });
    await send("Storage.clearDataForOrigin", { origin, storageTypes: "local_storage,indexeddb" });
    await send("Page.navigate", { url: origin });
    await until(() => evaluate("document.body.innerText.includes('New manager career')"));
    await click("New manager career");
    await until(() => evaluate("document.body.innerText.includes('Choose your club')"));
    await click("Begin your career");
    await until(() => evaluate("!!document.querySelector('.main-nav')"));
    for (const label of ["Club Facilities","Club Staff","Club Archive","Squad","Tactics","Squad Succession","Scouting","Worldwide Clubs","Worldwide Jobs","Manager Career","Staff Database"]) {
      const found = await evaluate(`(() => {const b=[...document.querySelectorAll('.main-nav .nav-link')].find(b=>b.querySelector('span')?.textContent.trim()===${JSON.stringify(label)});if(!b)return false; b.closest('details').open=true;b.click();return true})()`);
      if (!found) { console.log(device, label, "navigation unavailable"); continue; }
      await pause(550);
      const metrics = await evaluate(`(() => {const m=document.querySelector('main');return {width:document.documentElement.scrollWidth,viewport:innerWidth,mainHeight:m?.clientHeight,mainContent:m?.scrollHeight,bodyHeight:document.body.scrollHeight,viewHeight:innerHeight,heading:m?.querySelector('h1,h2')?.textContent}})()`);
      console.log(device, label, JSON.stringify(metrics));
      const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
      await writeFile(join("reports/compact-review", device + "-" + label.toLowerCase().replaceAll(" ", "-") + ".png"), Buffer.from(shot.data,"base64"));
    }
  }
} finally {
  socket?.close();
  chrome.kill();
  server?.kill();
}
