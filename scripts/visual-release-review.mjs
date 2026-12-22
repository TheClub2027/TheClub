import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const chromePath = process.env.CLUB_CHROME_PATH || "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const port = 9341, appPort = 3241;
const directory = "reports/visual-release";
await mkdir(directory, { recursive: true });
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", String(appPort)], {
  env: { ...process.env, CLUB_FREE_PREVIEW: "1" }, windowsHide: true, stdio: "ignore",
});
const chrome = spawn(chromePath, ["--headless=new", "--no-sandbox", "--disable-crash-reporter", "--disable-breakpad", "--no-first-run", "--disable-gpu",
  `--remote-debugging-port=${port}`, `--user-data-dir=${join(tmpdir(), `club-visual-${process.pid}`)}`], { windowsHide: true, stdio: "ignore" });
let socket;
async function waitFor(url) {
  for (let i = 0; i < 80; i++) {
    try { const r = await fetch(url, { signal: AbortSignal.timeout(1000) }); if (r.ok) return r; } catch { /* starting */ }
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  throw new Error(`Unavailable: ${url}`);
}
try {
  await waitFor(`http://127.0.0.1:${appPort}`);
  const targets = await (await waitFor(`http://127.0.0.1:${port}/json/list`)).json();
  socket = new WebSocket(targets.find(target => target.type === "page").webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let sequence = 0;
  const pending = new Map();
  socket.onmessage = message => {
    const response = JSON.parse(message.data), entry = pending.get(response.id);
    if (response.method === "Page.javascriptDialogOpening") {
      socket.send(JSON.stringify({ id: ++sequence, method: "Page.handleJavaScriptDialog", params: { accept: true, ...(response.params.type === "prompt" ? { promptText: response.params.defaultPrompt || "Browser Recovery Test" } : {}) } }));
      return;
    }
    if (!entry) return;
    pending.delete(response.id);
    if (response.error) entry.reject(new Error(response.error.message)); else entry.resolve(response.result);
  };
  function send(method, params = {}) {
    const id = ++sequence;
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => { pending.delete(id); reject(new Error(`Timed out: ${method}`)); }, 90000);
      pending.set(id, { resolve: value => { clearTimeout(timeout); resolve(value); }, reject: error => { clearTimeout(timeout); reject(error); } });
      socket.send(JSON.stringify({ id, method, params }));
    });
  }
  await send("Page.enable");
  async function waitForText(text) {
    for (let i = 0; i < 120; i++) {
      const result = await send("Runtime.evaluate", { expression: `document.body.innerText.includes(${JSON.stringify(text)})`, returnByValue: true });
      if (result.result.value) return;
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    throw new Error(`Page did not show ${text}`);
  }
  async function clickText(text) {
    const result = await send("Runtime.evaluate", { expression: `(() => { const button = [...document.querySelectorAll('button')].find(b => b.innerText.includes(${JSON.stringify(text)})); if (!button) return false; button.click(); return true; })()`, returnByValue: true });
    if (!result.result.value) throw new Error(`Button not found: ${text}`);
  }
  async function openWorkspace(label) {
    const result = await send("Runtime.evaluate", { expression: `(() => {
      const button = [...document.querySelectorAll('.main-nav .nav-link')].find(b => b.querySelector('span')?.textContent.trim() === ${JSON.stringify(label)});
      if (!button) return false;
      const group = button.closest('details');
      if (group) group.open = true;
      button.click();
      return true;
    })()`, returnByValue: true });
    if (!result.result.value) throw new Error(`Workspace not found: ${label}`);
  }
  async function inspectWorkspace(label, device) {
    const result = await send("Runtime.evaluate", { expression: `(() => {
      const main = document.querySelector('main');
      const controls = [...(main?.querySelectorAll('button,select,input') ?? [])].filter(el => {
        const rect = el.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0 && getComputedStyle(el).visibility !== 'hidden';
      });
      const clipped = controls.filter(el => {
        const rect = el.getBoundingClientRect();
        return rect.left < -2 || rect.right > innerWidth + 2;
      }).slice(0, 5).map(el => (el.getAttribute('aria-label') || el.innerText || el.tagName).slice(0, 70));
      return JSON.stringify({ width: document.documentElement.scrollWidth, viewport: innerWidth, controls: controls.length, clipped });
    })()`, returnByValue: true });
    const measurement = JSON.parse(result.result.value);
    console.log("workspace", device, label, measurement);
    if (measurement.width > measurement.viewport + 2) throw new Error(`${label} overflow on ${device}`);
    // Wide tables may intentionally scroll inside their own container.
  }
  for (const [name, width, height] of [["desktop", 1440, 900], ["laptop", 1024, 768], ["mobile", 390, 844]]) {
    if (process.env.CLUB_VISUAL_DEVICE && name !== process.env.CLUB_VISUAL_DEVICE) continue;
    const viewportWidth = process.env.CLUB_VISUAL_WIDTH ? Number(process.env.CLUB_VISUAL_WIDTH) : width;
    await send("Emulation.setDeviceMetricsOverride", { width: viewportWidth, height, deviceScaleFactor: 1, mobile: name === "mobile" });
    for (const path of ["/", "/help", "/legal/terms"]) {
      await send("Page.navigate", { url: `http://127.0.0.1:${appPort}${path}` });
      await waitForText(path === "/" ? "New manager career" : path === "/help" ? "Get help with your game" : "Terms of Sale");
      const measurement = await send("Runtime.evaluate", { expression: `JSON.stringify({title:document.title, width:document.documentElement.scrollWidth, viewport:innerWidth, text:document.body.innerText.slice(0,100)})`, returnByValue: true });
      const layout = JSON.parse(measurement.result.value);
      console.log(name, path, layout);
      const screenshot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
      await writeFile(join(directory, `${name}-${path.replaceAll("/", "-") || "home"}.png`), Buffer.from(screenshot.data, "base64"));
      if (layout.width > layout.viewport + 2) throw new Error(`Horizontal overflow on ${name} ${path}`);
    }
    await send("Storage.clearDataForOrigin", { origin: `http://127.0.0.1:${appPort}`, storageTypes: "local_storage,indexeddb" });
    await send("Page.navigate", { url: `http://127.0.0.1:${appPort}/` });
    await waitForText("New manager career");
    await clickText("New manager career");
    await waitForText("Choose your club");
    const setup = await send("Page.captureScreenshot", { format: "png" });
    await writeFile(join(directory, `${name}-career-setup.png`), Buffer.from(setup.data, "base64"));
    await clickText("Begin your career");
    await waitForText("Overview");
    await new Promise(resolve => setTimeout(resolve, 1500));
    const overview = await send("Page.captureScreenshot", { format: "png" });
    await writeFile(join(directory, `${name}-career-overview.png`), Buffer.from(overview.data, "base64"));
    const careerWidth = await send("Runtime.evaluate", { expression: "[document.documentElement.scrollWidth, innerWidth]", returnByValue: true });
    if (careerWidth.result.value[0] > careerWidth.result.value[1] + 2) throw new Error(`Career overflow on ${name}`);
    const header = await send("Runtime.evaluate", { expression: `JSON.stringify([...document.querySelectorAll('.topbar button')].map(el => {const r = el.getBoundingClientRect(); return {label: el.getAttribute('aria-label') || el.innerText, left: r.left, right: r.right};}))`, returnByValue: true });
    const headerBounds = JSON.parse(header.result.value);
    console.log("header", name, headerBounds);
    if (headerBounds.some(button => button.left < 0 || button.right > viewportWidth + 1)) throw new Error(`Header overflow on ${name}`);
    if (process.env.CLUB_VISUAL_LIVE_MATCH) {
      // Prepare an isolated matchday save in this temporary browser profile.
      const seeded = await send("Runtime.evaluate", { awaitPromise: true, returnByValue: true, expression: `new Promise((resolve, reject) => {
        const open = indexedDB.open('the-club-careers', 1);
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result, tx = db.transaction('careers', 'readwrite'), store = tx.objectStore('careers');
          const read = store.getAll();
          read.onsuccess = () => {
            const record = read.result.find(r => !r.id.startsWith('backup:'));
            if (!record) { tx.abort(); return; }
            const c = record.payload;
            const fixture = [...c.fixtures, ...(c.domesticCupFixtures ?? []), ...(c.continentalFixtures ?? [])]
              .filter(f => f.season === c.season && !f.played && (f.homeClubId === c.clubId || f.awayClubId === c.clubId))
              .sort((a,b) => a.date.localeCompare(b.date))[0];
            if (!fixture) { tx.abort(); return; }
            c.calendarDate = fixture.date;
            c.pressConferenceResponses = { ...c.pressConferenceResponses, [fixture.id]: 'Back the players' };
            c.players.forEach(p => { if (p.clubId === c.clubId && p.contractYears <= 1) p.contractYears = 2; });
            store.put(record);
          };
          tx.oncomplete = () => { db.close(); resolve(true); };
          tx.onabort = () => reject(tx.error ?? new Error('Matchday fixture unavailable'));
        };
      })` });
      if (seeded.exceptionDetails) throw new Error(seeded.exceptionDetails.text);
      await send("Page.reload");
      await waitForText("Continue career");
      await clickText("Continue career");
      await waitForText("Match Day");
      await clickText("Match Day");
      await waitForText("Live Match");
      await clickText("Live Match");
      await waitForText("Deliver pre-match talk");
      await clickText("Deliver pre-match talk");
      await clickText("Confirm plan & kick off");
      await waitForText("Live Commentary");
      await waitForText("Player Ratings");
      await waitForText("Park the Bus");
      await waitForText("All Out Attack");
      const layout = await send("Runtime.evaluate", { returnByValue: true, expression: `(() => ({
        venueAboveScore: document.querySelector('.match-venue-heading').getBoundingClientRect().bottom <= document.querySelector('.live-match-score').getBoundingClientRect().top,
        ratingsFirst: !!document.querySelector('.desk-both-ratings .desk-rating-team:nth-of-type(2)'),
        advice: !!document.querySelector('.desk-touchline-review[aria-label="Live tactical advice"]'),
        bounds: [...document.querySelectorAll('.live-match-dialog > *')].map(e => ({ cls: e.className, y: Math.round(e.getBoundingClientRect().y), h: Math.round(e.getBoundingClientRect().height) })),
        scoresVisible: (() => { const r = document.querySelector('.live-match-below-scores').getBoundingClientRect(); return r.height >= 60 && r.bottom <= window.innerHeight + 1; })(),
        presets: document.querySelectorAll('.live-style-presets button').length
      }))()` });
      console.log('Match layout bounds', name, layout.result.value.bounds);
      if (!layout.result.value.venueAboveScore || !layout.result.value.ratingsFirst || !layout.result.value.advice || layout.result.value.presets !== 7 || (name !== 'mobile' && (!layout.result.value.scoresVisible || !layout.result.value.bounds.some(b => String(b.cls).includes('single-broadcast-view') && b.h > 180)))) throw new Error(`Match desk layout failed on ${name}: ${JSON.stringify(layout.result.value)}`);
      await inspectWorkspace("Live Commentary", name);
      const initialShot = await send("Page.captureScreenshot", { format: "png" });
      await writeFile(join(directory, `${name}-live-commentary.png`), Buffer.from(initialShot.data, "base64"));
      await clickText("Kick Off · First Half");
      await clickText("Pause");
      await clickText("Substitutions & Instructions");
      await waitForText("Substitution");
      await send("Runtime.evaluate", { expression: `document.querySelector('#live-match-tab-tactics').click()` });
      await waitForText("Apply touchline changes");
      await inspectWorkspace("Live Match Controls", name);
      const rail = await send("Runtime.evaluate", { returnByValue: true, expression: `(() => {
        const rail = document.querySelector('.single-broadcast-right');
        const bounds = rail.getBoundingClientRect();
        return [...rail.children].map(el => { const r = el.getBoundingClientRect(); return { left: r.left, width: r.width, railWidth: bounds.width }; });
      })()` });
      console.log("Match rail bounds", name, rail.result.value);
      if (rail.result.value.some(r => r.width < r.railWidth - 20)) throw new Error(`Match rail panels are squeezed on ${name}`);
      const shot = await send("Page.captureScreenshot", { format: "png" });
      await writeFile(join(directory, `${name}-live-match.png`), Buffer.from(shot.data, "base64"));
      console.log("Browser live match passed", name);
      continue;
    }
    if (process.env.CLUB_VISUAL_SAVE_RECOVERY) {
      // Exercise the real browser database and the recovery UI in a fresh
      // temporary Chrome profile. No account or external service is used.
      async function evaluate(expression) {
        const result = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
        if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
        return result.result.value;
      }
      async function waitForValue(expression) {
        for (let attempt = 0; attempt < 120; attempt++) {
          if (await evaluate(expression)) return;
          await new Promise(resolve => setTimeout(resolve, 500));
        }
        throw new Error(`Browser recovery condition timed out: ${expression}`);
      }
      const readRecords = `new Promise((resolve, reject) => {
        const request = indexedDB.open('the-club-careers', 1);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result, tx = db.transaction('careers', 'readonly');
          const read = tx.objectStore('careers').getAll();
          tx.oncomplete = () => { db.close(); resolve(read.result.map(r => ({ id: r.id, revision: r.revision ?? 0, manager: r.payload.manager }))); };
          tx.onerror = () => reject(tx.error);
        };
      })`;
      await waitForValue(`(${readRecords}).then(rows => rows.some(r => !r.id.startsWith('backup:')))`);
      const initial = await evaluate(readRecords);
      const original = initial.find(row => !row.id.startsWith("backup:"));
      await waitForValue(`document.querySelector('.topbar button') !== null`);
      await clickText("Save game");
      await waitForValue(`(${readRecords}).then(rows => rows.some(r => r.id === ${JSON.stringify("backup:" + original.id)}))`);
      await clickText("Exit Game");
      await waitForText("Load career");
      await clickText("Load career");
      await waitForText("Return to a save");
      await evaluate(`document.querySelector('[aria-label="Restore previous automatic backup"]').click()`);
      await waitForText("Overview");
      await waitForValue(`(${readRecords}).then(rows => rows.some(r => r.id === ${JSON.stringify(original.id)} && r.revision > ${original.revision}))`);
      const recovered = await evaluate(readRecords);
      if (!recovered.some(row => !row.id.startsWith("backup:") && row.id !== original.id))
        throw new Error("Recovery did not preserve the current career as a separate save");
      if (!recovered.some(row => row.id === original.id && row.revision > original.revision))
        throw new Error("Recovery did not update the original career revision");
      console.log("Browser save recovery passed", name, recovered.length);
      continue;
    }
    if (process.env.CLUB_VISUAL_HEADER_ONLY) continue;
    if (process.env.CLUB_VISUAL_STAFF_ONLY) {
      await openWorkspace("Club Staff");
      await waitForText("Staff Positions");
      await inspectWorkspace("Staff Positions", name);
      const selected = await send("Runtime.evaluate", { expression: `(() => {
        const card = [...document.querySelectorAll('.staff-position-card')].find(el => el.textContent.includes('Director of Football'));
        const button = [...(card?.querySelectorAll('button') ?? [])].find(el => /Fill Position|Find Replacement/.test(el.innerText));
        if (!button) return false;
        button.click(); return true;
      })()`, returnByValue: true });
      if (!selected.result.value) throw new Error("Director of Football position missing");
      await waitForText("Recruiting for");
      const role = await send("Runtime.evaluate", { expression: `document.querySelector('.people-filters select')?.value`, returnByValue: true });
      if (role.result.value !== "Sporting Director") throw new Error("Director candidate filter missing");
      await clickText("Back to Staff Positions");
      await waitForText("Staff Positions");
      const shot = await send("Page.captureScreenshot", { format: "png" });
      await writeFile(join(directory, `${name}-staff-positions.png`), Buffer.from(shot.data, "base64"));
      await clickText("Request Places");
      await waitForText("Request Board Approval");
      await clickText("Submit Request");
      await waitForText("Board Assessment");
      await inspectWorkspace("Board Requests", name);
      continue;
    }
    {
      for (const section of ["Inbox", "Newsroom", "Finances", "Squad", "Tactics", "Training", "Transfers", "Scouting", "Club Staff", "Fixtures"]) {
        await openWorkspace(section);
        await new Promise(resolve => setTimeout(resolve, 1200));
        await inspectWorkspace(section, name);
        try {
          const shot = await send("Page.captureScreenshot", { format: "png" });
          await writeFile(join(directory, `${name}-workspace-${section.toLowerCase().replaceAll(" ", "-")}.png`), Buffer.from(shot.data, "base64"));
        } catch (error) { console.warn(name, section, error.message); }
      }
    }
    await openWorkspace("Manager Workspace");
    await waitForText("Evidence Desk");
    await clickText("Evidence Desk");
    await waitForText("Decision Queue");
    for (const section of ["Decision Queue", "Tactical Evidence", "Financial Variance", "Career Timeline"]) {
      await clickText(section);
      await waitForText(section);
      await inspectWorkspace(section, name);
      const shot = await send("Page.captureScreenshot", { format: "png" });
      await writeFile(join(directory, `${name}-evidence-${section.toLowerCase().replaceAll(" ", "-")}.png`), Buffer.from(shot.data, "base64"));
    }
  }
} finally { socket?.close(); chrome.kill(); server.kill(); }
