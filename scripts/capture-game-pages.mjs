import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const origin = "http://127.0.0.1:3251", debugPort = 9351;
const directory = "reports/game-page-screenshots";
await mkdir(directory, { recursive: true });
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "3251"], { windowsHide: true, stdio: "ignore" });
const chrome = spawn(process.env.CLUB_CHROME_PATH || "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", [
  "--headless=new", "--no-sandbox", "--disable-gpu", "--no-first-run", `--remote-debugging-port=${debugPort}`, `--user-data-dir=${join(tmpdir(), `club-screens-${process.pid}`)}`
], { windowsHide: true, stdio: "ignore" });
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
async function waitFor(fn) {
  for (let i = 0; i < 160; i++) { try { const value = await fn(); if (value) return value; } catch {} await pause(500); }
  throw Error("Timed out waiting for the game or browser");
}
let socket, sequence = 0;
const pending = new Map();
async function send(method, params = {}) {
  const id = ++sequence;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { pending.delete(id); reject(Error(`Timed out: ${method}`)); }, 90000);
    pending.set(id, { resolve: value => { clearTimeout(timer); resolve(value); }, reject: error => { clearTimeout(timer); reject(error); } });
    socket.send(JSON.stringify({ id, method, params }));
  });
}
async function evaluate(expression) {
  const result = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) throw Error(result.exceptionDetails.text);
  return result.result.value;
}
async function clickButton(label) {
  if (!await evaluate(`(() => { const b = [...document.querySelectorAll('button')].find(b => b.innerText.trim().includes(${JSON.stringify(label)})); if (!b) return false; b.click(); return true; })()`)) throw Error(`Missing button ${label}`);
}
async function capture(device, label) {
  await pause(700);
  const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
  await writeFile(join(directory, `${device}-${label.toLowerCase().replaceAll(" ", "-")}.png`), Buffer.from(shot.data, "base64"));
  console.log(device, label);
}
try {
  await waitFor(async () => (await fetch(origin)).ok);
  const targets = await waitFor(async () => (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json());
  socket = new WebSocket(targets.find(t => t.type === "page").webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  socket.onmessage = event => {
    const message = JSON.parse(event.data), entry = pending.get(message.id);
    if (!entry) return;
    pending.delete(message.id);
    if (message.error) entry.reject(Error(message.error.message)); else entry.resolve(message.result);
  };
  await send("Page.enable");
  for (const [device, width, height] of [["desktop", 1440, 900], ["laptop", 1024, 768], ["mobile", 390, 844]]) {
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: device === "mobile" });
    await send("Emulation.setTouchEmulationEnabled", { enabled: device === "mobile" });
    await send("Storage.clearDataForOrigin", { origin, storageTypes: "local_storage,indexeddb,session_storage" });
    await send("Page.navigate", { url: origin });
    await waitFor(() => evaluate("document.body.innerText.includes('New manager career')"));
    await capture(device, "Landing");
    await clickButton("New manager career");
    await waitFor(() => evaluate("document.body.innerText.includes('Choose your club')"));
    await capture(device, "Club Selection");
    await clickButton("Begin your career");
    await waitFor(() => evaluate("!!document.querySelector('.main-nav')"));
    await capture(device, "Overview");
    for (const label of ["Inbox", "Newsroom", "Club Facilities", "Finances", "Board", "Club Staff", "Club Archive", "Squad", "Tactics", "Training", "Medical", "Squad Succession", "Scouting", "Transfers", "Worldwide Clubs", "Staff Database", "Worldwide Jobs", "Manager Career"]) {
      const found = await evaluate(`(() => { const b = [...document.querySelectorAll('.main-nav .nav-link')].find(b => b.querySelector('span')?.textContent.trim() === ${JSON.stringify(label)}); if (!b) return false; b.closest('details').open = true; b.click(); return true; })()`);
      if (!found) throw Error(`Missing workspace ${label}`);
      await capture(device, label);
    }
  }
} finally { socket?.close(); chrome.kill(); server.kill(); }
