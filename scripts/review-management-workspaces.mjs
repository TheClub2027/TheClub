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
  await mkdir("reports/management-review", { recursive: true });
  for (const [device, width, height] of [["desktop",1440,900],["laptop",1024,768],["mobile",390,844]]) {
    if (process.env.CLUB_REVIEW_DEVICE && device !== process.env.CLUB_REVIEW_DEVICE) continue;
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: device === "mobile" });
    await send("Storage.clearDataForOrigin", { origin, storageTypes: "local_storage,indexeddb" });
    await send("Page.navigate", { url: origin });
    await until(() => evaluate("document.body.innerText.includes('New manager career')"));
    await click("New manager career");
    await until(() => evaluate("document.body.innerText.includes('Choose your club')"));
    await click("Begin your career");
    await until(() => evaluate("!!document.querySelector('.club-navigation')"));
    for (const label of ["Newsroom","Club Facilities","Club Staff","Squad","Tactics","Training","Transfers","Worldwide Clubs","Worldwide Jobs","Staff Database"]) {
      if (process.env.CLUB_REVIEW_LABELS && !process.env.CLUB_REVIEW_LABELS.split("|").includes(label)) continue;
      await evaluate("window.dispatchEvent(new Event('the-club-search'))");
      await pause(200);
      const found = await evaluate(`(() => {const b=[...document.querySelectorAll('.club-rail-search-results button')].find(b=>b.textContent.trim()===${JSON.stringify(label)});if(!b)return false;b.click();return true})()`);
      if (!found) { console.log(device, label, "navigation unavailable"); continue; }
      await pause(550);
      const metrics = await evaluate(`(() => {const m=document.querySelector('main');return {width:document.documentElement.scrollWidth,viewport:innerWidth,mainHeight:m?.clientHeight,mainContent:m?.scrollHeight,bodyHeight:document.body.scrollHeight,viewHeight:innerHeight,heading:m?.querySelector('h1,h2')?.textContent}})()`);
      console.log(device, label, JSON.stringify(metrics));
      if (process.env.CLUB_REVIEW_METRICS) console.log("Root CSS", await evaluate(`(() => {
        const found=[];const walk=rules=>{for(const r of rules){if(r.cssRules)walk(r.cssRules);else if(r.selectorText && /zoom/.test(r.style?.cssText||'') && document.documentElement.matches(r.selectorText)) found.push(r.cssText.slice(0,180));}};
        for(const sheet of document.styleSheets){try{walk(sheet.cssRules)}catch{}}
        return {zoom:getComputedStyle(document.documentElement).zoom,found};
      })()`));
      if (process.env.CLUB_REVIEW_METRICS) console.log("Shell styles", await evaluate(`(() => {
        const props = e => { if(!e)return null;const s=getComputedStyle(e),r=e.getBoundingClientRect();return {class:e.className,height:r.height,top:r.top,cssHeight:s.height,min:s.minHeight,overflow:s.overflow,display:s.display,rows:s.gridTemplateRows,flex:s.flex,zoom:s.zoom,position:s.position}; };
        return [document.documentElement,document.body,document.querySelector('.app-shell'),document.querySelector('.main-shell'),document.querySelector('.topbar'),document.querySelector('main'),document.querySelector('.app-footer')].map(props);
      })()`));
      const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
      await writeFile(join("reports/management-review", device + "-" + label.toLowerCase().replaceAll(" ", "-") + ".png"), Buffer.from(shot.data,"base64"));
      if (device === "desktop" && label === "Squad") {
        const opened = await evaluate("(() => { const b=document.querySelector('.squad-roster-table-player') || [...document.querySelectorAll('main button')].find(b=>b.textContent.trim()==='Sean Kelly'); if(!b)return false; b.click();return true; })()");
        if (!opened) throw Error("Own player profile link missing");
        await pause(350);
        const own = await evaluate("!!document.querySelector('.performance-matrix') && !document.querySelector('.performance-locked')");
        console.log("Own player attributes", own);
        if (!own) throw Error("Own player attributes are locked");
        await evaluate("document.querySelector('[aria-label=\"Close player profile\"]')?.click()");
        await until(() => evaluate("!document.querySelector('.performance-modal')"));
      }
      if (device === "desktop" && label === "Tactics") {
        await click("Without the ball");
        await pause(250);
        const phase = await evaluate("document.body.innerText.includes('Without the ball') && !!document.querySelector('.phase-workspace')");
        console.log("Tactical phase navigation", phase);
        if (!phase) throw Error("Tactical phase editor did not open");
      }
      if (device === "desktop" && label === "Training") {
        await click("Individual training");
        await pause(250);
        const individual = await evaluate("!!document.querySelector('.td-individual .td-detail') && !!document.querySelector('.td-individual table')");
        console.log("Individual training", individual);
        if (!individual) throw Error("Individual training did not open");
        await click("Training calendar");
        await pause(250);
        const calendar = await evaluate("!!document.querySelector('.td-calendar')");
        console.log("Training calendar", calendar);
        if (!calendar) throw Error("Training calendar did not open");
      }
      if (device === "desktop" && label === "Worldwide Jobs") {
        console.log("Manager directory", await evaluate("document.body.innerText.includes('Untouchable') || document.body.innerText.includes('Stable') || document.body.innerText.includes('Secure')"));
      }
      if (device === "desktop" && label === "Club Facilities") {
        const result = await evaluate(`(() => {
          const nav = document.querySelector('.stadium-stand-quick-select');
          const button = nav?.querySelectorAll('button')[1];
          if (!button) return 'missing stand navigation';
          button.click(); return 'selected east';
        })()`);
        await pause(400);
        const controls = await evaluate(`(() => {
          const roof = document.querySelector('[aria-label="East stand roof"]');
          const tier = document.querySelector('[aria-label="Add a tier to the East stand"]');
          if (!roof || !tier) return 'missing east controls';
          tier.click(); return 'tier changed';
        })()`);
        console.log('Stadium interaction', result, controls);
        if (controls !== 'tier changed') throw Error(controls);
        await pause(300);
        const detailShot = await send("Page.captureScreenshot", { format:"png", captureBeyondViewport:false });
        await writeFile("reports/management-review/desktop-stadium-editor.png", Buffer.from(detailShot.data,"base64"));
        await click("Gallery · designs first");
        await pause(300);
        const gallery = await evaluate("!!document.querySelector('.stand-gallery-option')");
        if (!gallery) throw Error("Stand design gallery did not open");
        const galleryShot = await send("Page.captureScreenshot", { format:"png", captureBeyondViewport:false });
        await writeFile("reports/management-review/desktop-stadium-gallery.png", Buffer.from(galleryShot.data,"base64"));
      }
    }
  }
} finally {
  socket?.close();
  chrome.kill();
  server?.kill();
}
