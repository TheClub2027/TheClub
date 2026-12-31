import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const output = "reports/match-layout-previews";
await mkdir(output, { recursive: true });
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "3242"], { windowsHide: true, stdio: "ignore" });
const chrome = spawn(process.env.CLUB_CHROME_PATH || "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", ["--headless=new", "--disable-gpu", "--no-first-run", "--remote-debugging-port=9342", `--user-data-dir=${join(tmpdir(), `club-layout-preview-${process.pid}`)}`], { windowsHide: true, stdio: "ignore" });
let socket;
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
async function waitFor(url) {
  for (let i = 0; i < 100; i++) {
    try { const response = await fetch(url, { signal: AbortSignal.timeout(1000) }); if (response.ok) return response; } catch {}
    await delay(500);
  }
  throw new Error(`Unavailable: ${url}`);
}
try {
  await waitFor("http://127.0.0.1:3242/matchday-layouts");
  const targets = await (await waitFor("http://127.0.0.1:9342/json/list")).json();
  socket = new WebSocket(targets.find(target => target.type === "page").webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let id = 0;
  const pending = new Map();
  socket.onmessage = event => {
    const message = JSON.parse(event.data), entry = pending.get(message.id);
    if (!entry) return;
    pending.delete(message.id);
    if (message.error) entry.reject(new Error(message.error.message)); else entry.resolve(message.result);
  };
  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const key = ++id;
      pending.set(key, { resolve, reject });
      socket.send(JSON.stringify({ id: key, method, params }));
    });
  }
  const evaluate = async expression => (await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result.value;
  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: "http://127.0.0.1:3242/matchday-layouts" });
  for (let i = 0; i < 100 && !await evaluate("!!document.querySelector('.studio-board')"); i++) await delay(300);
  for (const [index, name] of ["broadcast-centre", "final-score", "studio-desk", "tactical-hub", "matchday-wire"].entries()) {
    if (!await evaluate(`(() => { const b = document.querySelectorAll('.studio-presets button')[${index}]; if (!b) return false; b.click(); return true; })()`)) throw new Error("Preview unavailable");
    await delay(900);
    const bounds = await evaluate("(() => { const r = document.querySelector('.studio-board').getBoundingClientRect(); return {x:r.x+scrollX,y:r.y+scrollY,width:r.width,height:r.height,scale:1}; })()");
    const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: bounds });
    await writeFile(join(output, `${index + 1}-${name}.png`), Buffer.from(shot.data, "base64"));
    console.log(name, bounds);
  }
} finally {
  socket?.close();
  chrome.kill();
  server.kill();
}
