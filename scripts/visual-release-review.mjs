import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const chromePath = process.env.CLUB_CHROME_PATH || "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const port = 9341, appPort = 3241;
const directory = process.env.CLUB_REVIEW_DIRECTORY || "reports/visual-release";
await mkdir(directory, { recursive: true });
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", String(appPort)], {
  env: { ...process.env, CLUB_FREE_PREVIEW: "1" }, windowsHide: true, stdio: "ignore",
});
const chrome = spawn(chromePath, ["--headless=new", "--no-sandbox", "--disable-crash-reporter", "--disable-breakpad", "--no-first-run", ...(process.env.CLUB_VISUAL_CREST ? ["--enable-unsafe-swiftshader"] : ["--disable-gpu"]),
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
      const result = await send("Runtime.evaluate", { expression: `document.body.textContent.toLowerCase().includes(${JSON.stringify(text.toLowerCase())})`, returnByValue: true });
      if (result.result.value) return;
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    const body = await send("Runtime.evaluate", { expression: "document.body.innerText.slice(0,2500)", returnByValue: true });
    throw new Error(`Page did not show ${text}: ${body.result.value}`);
  }
  async function clickText(text) {
    const result = await send("Runtime.evaluate", { expression: `(() => { const button = [...document.querySelectorAll('button')].find(b => b.textContent.toLowerCase().includes(${JSON.stringify(text.toLowerCase())})); if (!button) return false; button.click(); return true; })()`, returnByValue: true });
    if (!result.result.value) throw new Error(`Button not found: ${text}`);
  }
  async function openWorkspace(label) {
    const find = async () => (await send("Runtime.evaluate", { expression: `(() => {
      const button = [...document.querySelectorAll('.club-navigation button')].find(b => (b.querySelector('span')?.textContent.trim() || b.textContent.trim()) === ${JSON.stringify(label)} && !b.classList.contains('club-rail-heading'));
      if (!button) return false;
      button.click(); return true;
    })()`, returnByValue: true })).result.value;
    if (await find()) return;
    await send("Runtime.evaluate", { expression: "window.dispatchEvent(new Event('the-club-search'))" });
    await new Promise(resolve => setTimeout(resolve, 150));
    if (!await find()) throw new Error("Workspace not found: " + label);
  }
  async function inspectWorkspace(label, device) {
    const result = await send("Runtime.evaluate", { expression: `(() => {
      const main = document.querySelector('main');
      const controls = [...(main?.querySelectorAll('button,select,input') ?? [])].filter(el => {
        const rect = el.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0 && getComputedStyle(el).visibility !== 'hidden';
      });
      const accessibleName = el => {
        const labelledBy = (el.getAttribute('aria-labelledby') || '').split(/\\s+/).filter(Boolean)
          .map(id => document.getElementById(id)?.innerText || '').join(' ');
        const labels = el.labels ? [...el.labels].map(label => label.innerText).join(' ') : '';
        return (el.getAttribute('aria-label') || labelledBy || el.getAttribute('title') || labels || el.value || el.innerText || '').trim();
      };
      const unnamed = controls.filter(el => !accessibleName(el)).slice(0, 12)
        .map(el => ({ tag: el.tagName, type: el.type || '', className: el.className?.toString().slice(0, 65) || '' }));
      const undersized = controls.filter(el => {
        const rect = el.getBoundingClientRect();
        return rect.width < 24 || rect.height < 24;
      }).slice(0, 12).map(el => ({ name: accessibleName(el).slice(0, 50), width: Math.round(el.getBoundingClientRect().width), height: Math.round(el.getBoundingClientRect().height) }));
      const clipped = controls.filter(el => {
        const rect = el.getBoundingClientRect();
        return rect.left < -2 || rect.right > innerWidth + 2;
      }).slice(0, 5).map(el => (el.getAttribute('aria-label') || el.innerText || el.tagName).slice(0, 70));
      const findings = [];
      if (${Boolean(process.env.CLUB_LAYOUT_AUDIT)} && main) {
        const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
        const fragments = [];
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          const el = node.parentElement, value = node.textContent.trim();
          if (!value || !el || el.closest('svg,canvas,script,style,option,textarea,[hidden],.sr-only,[aria-hidden="true"]')) continue;
          const style = getComputedStyle(el);
          if (style.visibility !== 'visible' || style.display === 'none') continue;
          let closed = false;
          for (let p = el.parentElement; p && p !== main; p = p.parentElement) {
            if (p.tagName === 'DETAILS' && !p.open && !p.querySelector(':scope > summary')?.contains(el)) closed = true;
          }
          if (closed) continue;
          const range = document.createRange(); range.selectNodeContents(node);
          for (const rect of range.getClientRects()) {
            if (rect.width < 3 || rect.height < 4 || rect.bottom < 0 || rect.top > innerHeight || rect.right < 0 || rect.left > innerWidth) continue;
            let visible = true;
            for (let p = el; p && p !== main; p = p.parentElement) {
              const s = getComputedStyle(p), r = p.getBoundingClientRect();
              if (/(hidden|auto|scroll|clip)/.test(s.overflowX) && (rect.right < r.left || rect.left > r.right)) visible = false;
              if (/(hidden|auto|scroll|clip)/.test(s.overflowY) && (rect.bottom < r.top || rect.top > r.bottom)) visible = false;
            }
            if (visible) fragments.push({ el, rect, value: value.slice(0, 45) });
          }
        }
        for (let i = 0; i < fragments.length && findings.length < 15; i++) {
          const a = fragments[i];
          for (let j = i + 1; j < fragments.length && findings.length < 15; j++) {
            const b = fragments[j];
            if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) continue;
            const w = Math.min(a.rect.right,b.rect.right)-Math.max(a.rect.left,b.rect.left);
            const h = Math.min(a.rect.bottom,b.rect.bottom)-Math.max(a.rect.top,b.rect.top);
            if (w > 5 && h > 4 && w*h > Math.min(a.rect.width*a.rect.height,b.rect.width*b.rect.height)*.18)
              findings.push([a.value,b.value, Math.round(w), Math.round(h), a.el.className?.toString().slice(0,50), b.el.className?.toString().slice(0,50)]);
          }
        }
      }
      return JSON.stringify({ width: document.documentElement.scrollWidth, viewport: innerWidth, controls: controls.length, unnamed, undersized, clipped, findings });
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
    await send("Storage.clearDataForOrigin", { origin: `http://127.0.0.1:${appPort}`, storageTypes: "local_storage,indexeddb" });
    await send("Runtime.evaluate", { expression: "try { sessionStorage.clear() } catch {}" });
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
    await waitForText("Snapshot");
    await new Promise(resolve => setTimeout(resolve, 1500));
    const overview = await send("Page.captureScreenshot", { format: "png" });
    await writeFile(join(directory, `${name}-career-overview.png`), Buffer.from(overview.data, "base64"));
    const careerWidth = await send("Runtime.evaluate", { expression: "[document.documentElement.scrollWidth, innerWidth]", returnByValue: true });
    if (careerWidth.result.value[0] > careerWidth.result.value[1] + 2) throw new Error(`Career overflow on ${name}`);
    if (name === "mobile") {
      await send("Runtime.evaluate", { expression: 'document.querySelector(".club-rail-toggle")?.click()' });
      await new Promise(resolve => setTimeout(resolve, 150));
      const opened = await send("Runtime.evaluate", { expression: 'document.querySelector(".club-navigation")?.classList.contains("mobile-open")', returnByValue: true });
      if (!opened.result.value) throw new Error("Mobile navigation failed to open");
      await send("Runtime.evaluate", { expression: 'document.querySelector(".club-rail-toggle")?.click()' });
      await new Promise(resolve => setTimeout(resolve, 150));
      const closed = await send("Runtime.evaluate", { expression: '!document.querySelector(".club-navigation")?.classList.contains("mobile-open")', returnByValue: true });
      if (!closed.result.value) throw new Error("Mobile navigation failed to close");
    }
    const header = await send("Runtime.evaluate", { expression: `JSON.stringify([...document.querySelectorAll('.topbar button')].map(el => {const r = el.getBoundingClientRect(); return {label: el.getAttribute('aria-label') || el.innerText, left: r.left, right: r.right};}))`, returnByValue: true });
    const headerBounds = JSON.parse(header.result.value);
    console.log("header", name, headerBounds);
    if (headerBounds.some(button => button.left < 0 || button.right > viewportWidth + 1)) throw new Error(`Header overflow on ${name}`);
    if (process.env.CLUB_VISUAL_COMPETITIONS) {
      await openWorkspace("World & Regional Overview");
      await waitForText("World overview");
      await openWorkspace("European Overview");
      await waitForText("European overview");
      await waitForText("Top 10 Europe leagues");
      await waitForText("European competition desk");
      await inspectWorkspace("European overview", name);
      const shot = await send("Page.captureScreenshot", { format: "png" });
      await writeFile(join(directory, `${name}-europe-overview.png`), Buffer.from(shot.data, "base64"));
      const explorer = await send("Runtime.evaluate", { returnByValue: true, expression: `(() => {
        const select = document.querySelector('[aria-label="Competition explorer"] select');
        if (!select || select.options.length < 2) return false;
        const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set;
        const option = [...select.options].find(o => o.value.startsWith('league:') && o.value !== select.value);
        if (!option) return false;
        setter.call(select, option.value); select.dispatchEvent(new Event('change', { bubbles: true }));
        return option.value;
      })()` });
      if (!explorer.result.value) throw new Error(`Competition selector unavailable on ${name}`);
      await new Promise(resolve => setTimeout(resolve, 300));
      const ranking = await send("Runtime.evaluate", { returnByValue: true, expression: `(() => {
        const desk = document.querySelector('[aria-label="Competition explorer"]');
        const card = [...desk.querySelectorAll('article')].find(a => a.textContent.includes('Top assists'));
        const button = card?.querySelector('button[aria-expanded]'); if (!button) return false;
        button.click(); return true;
      })()` });
      if (!ranking.result.value) throw new Error(`Assist leaderboard unavailable on ${name}`);
      await waitForText("Top assists · Top 20");
      await openWorkspace("Awards");
      await waitForText("Monthly awards");
      await inspectWorkspace("League awards", name);
      console.log("Competition overview passed", name);
      continue;
    }
    if (process.env.CLUB_VISUAL_WORLD_SEARCH) {
      const evaluate = async expression => (await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result.value;
      if (name === "mobile") {
        if (!await evaluate(`(() => { const b = document.querySelector('.system-search-trigger'); if (!b || !b.getBoundingClientRect().width) return false; b.click(); return true; })()`)) throw new Error("Mobile search trigger unavailable");
      } else await evaluate(`document.querySelector('.system-search input').focus()`);
      await new Promise(resolve => setTimeout(resolve, 200));
      const search = await evaluate(`(() => { const input = document.querySelector('.system-search input'); if (document.activeElement !== input) return false; const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; setter.call(input, 'Training'); input.dispatchEvent(new Event('input', {bubbles:true})); return true; })()`);
      if (!search) throw new Error("World search failed to focus");
      await waitForText("Training");
      await new Promise(resolve => setTimeout(resolve, 500));
      const bounds = await evaluate(`(() => { const list = document.querySelector('.system-search-results'); const r = list?.getBoundingClientRect(); return r && {left:r.left,right:r.right, options:list.querySelectorAll('[role=option]').length}; })()`);
      if (!bounds || bounds.left < 0 || bounds.right > viewportWidth + 1 || !bounds.options) throw new Error(`World search results unusable on ${name}`);
      const searchShot = await send("Page.captureScreenshot", { format: "png" });
      await writeFile(join(directory, `${name}-world-search.png`), Buffer.from(searchShot.data, "base64"));
      await evaluate(`document.querySelector('.system-search input').dispatchEvent(new KeyboardEvent('keydown', {key:'Escape',bubbles:true}))`);
      await new Promise(resolve => setTimeout(resolve, 150));
      if (!await evaluate(`!document.querySelector('.system-search-results')`)) throw new Error("Escape did not close search");
      console.log("World search passed", name);
      continue;
    }
    if (process.env.CLUB_VISUAL_PLAYER_TRADING) {
      await openWorkspace("Finances");
      await clickText("Player Trading");
      await waitForText("Player Profit, Loss & Valuation");
      await inspectWorkspace("Manager Player Trading", name);
      await clickText("Sold Players");
      await waitForText("Sold Price");
      await clickText("Exit Game");
      await waitForText("New ownership career");
      await clickText("New ownership career");
      await waitForText("Buy your first club");
      await clickText("Acquire this club");
      await waitForText("Ownership Office");
      await clickText("Player Trading");
      await waitForText("Player Profit, Loss & Valuation");
      await inspectWorkspace("Owner Player Trading", name);
      const shot = await send("Page.captureScreenshot", { format: "png" });
      await writeFile(join(directory, `${name}-owner-player-trading.png`), Buffer.from(shot.data, "base64"));
      console.log("Player trading modes passed", name);
      continue;
    }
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
    if (process.env.CLUB_VISUAL_CREST) {
      await openWorkspace("Club Facilities");
      for (let i = 0; i < 90; i++) {
        const ready = await send("Runtime.evaluate", { expression: `!!document.querySelector(".stadium-scene-shell canvas") && !document.querySelector(".stadium-ground-loading")`, returnByValue: true });
        if (ready.result.value) break;
        await new Promise(resolve => setTimeout(resolve, 500));
      }
      await new Promise(resolve => setTimeout(resolve, 2500));
      await send("Runtime.evaluate", { expression: `document.querySelector('button[aria-label="Zoom in"]')?.click(); document.querySelector('button[aria-label="Zoom in"]')?.click();` });
      await new Promise(resolve => setTimeout(resolve, 900));
      const shot = await send("Page.captureScreenshot", { format: "png" });
      await writeFile(join(directory, `${name}-stadium-crest.png`), Buffer.from(shot.data, "base64"));
      const state = await send("Runtime.evaluate", { expression: `JSON.stringify({ canvas: !!document.querySelector(".stadium-scene-shell canvas"), loading: !!document.querySelector(".stadium-ground-loading"), crest: document.querySelector(".stadium-crest-texture-source")?.dataset.textureStatus, plan: !!document.querySelector(".stadium-scene-preview") })`, returnByValue: true });
      console.log("Crest scene", state.result.value);
      continue;
    }
    if (process.env.CLUB_VISUAL_CAMPUS_ACCESS) {
      await openWorkspace("Club Facilities");
      const clicked = await send("Runtime.evaluate", { returnByValue: true, expression: `(() => {
        const b = document.querySelector('#facility-summary-tab-inspection'); if (!b) return false; b.click(); return true;
      })()` });
      if (!clicked.result.value) throw new Error("Inspection tab unavailable");
      await waitForText("CAMPUS WALKWAYS");
      await send("Runtime.evaluate", { expression: "document.querySelector('.campus-route-list, .ground-inspection')?.scrollIntoView({block:'center',behavior:'instant'})" });
      await new Promise(resolve => setTimeout(resolve, 600));
      const shot = await send("Page.captureScreenshot", { format: "png" });
      await writeFile(join(directory, `${name}-campus-access.png`), Buffer.from(shot.data, "base64"));
      console.log("Campus inspection passed", name);
      continue;
    }
    if (process.env.CLUB_VISUAL_WORK_SCHEDULE) {
      await openWorkspace("Club Facilities");
      await waitForText("STAND IMPACT");
      const click = async selector => (await send("Runtime.evaluate", { returnByValue: true, expression: `(() => {
        const b = document.querySelector(${JSON.stringify(selector)}); if (!b || b.disabled) return false; b.click(); return true;
      })()` })).result.value;
      if (!await click(".stand-add-tier")) throw new Error("No editable stand tier");
      if (!await click("#facility-summary-tab-plan")) throw new Error("No build plan tab");
      await waitForText("Proposed stand programme");
      const result = (await send("Runtime.evaluate", { returnByValue: true, expression: `(() => {
        const panel = document.querySelector('.stadium-work-schedule');
        panel?.scrollIntoView({block:'center',behavior:'instant'});
        return panel ? panel.querySelectorAll('.work-schedule-rows article').length : 0;
      })()` })).result.value;
      if (!result) throw new Error("No stand work rows");
      await new Promise(resolve => setTimeout(resolve, 500));
      const shot = await send("Page.captureScreenshot", { format: "png" });
      await writeFile(join(directory, `${name}-work-schedule.png`), Buffer.from(shot.data, "base64"));
      console.log("Work schedule passed", name, result);
      continue;
    }
    if (process.env.CLUB_VISUAL_STAND_IMPACT) {
      await openWorkspace("Club Facilities");
      await waitForText("STAND IMPACT");
      const readImpact = async () => (await send("Runtime.evaluate", { returnByValue: true, expression: `(() => {
        const p = document.querySelector('.stand-impact-panel');
        return p ? [...p.querySelectorAll('.stand-impact-metrics b')].map(e => e.textContent) : null;
      })()` })).result.value;
      const before = await readImpact();
      const clicked = await send("Runtime.evaluate", { returnByValue: true, expression: `(() => {
        const b = document.querySelector('.stand-add-tier');
        if (!b || b.disabled) return false;
        b.click(); return true;
      })()` });
      if (!clicked.result.value) throw new Error("No editable stand tier");
      await new Promise(resolve => setTimeout(resolve, 500));
      const after = await readImpact();
      if (!before || !after || before[2] === after[2]) throw new Error("Capacity did not update: " + JSON.stringify({before, after}));
      await send("Runtime.evaluate", { expression: "document.querySelector('.stand-impact-panel')?.scrollIntoView({block:'center',behavior:'instant'})" });
      await new Promise(resolve => setTimeout(resolve, 400));
      const shot = await send("Page.captureScreenshot", { format: "png" });
      await writeFile(join(directory, `${name}-stand-impact.png`), Buffer.from(shot.data, "base64"));
      console.log("Stand impact passed", name, {before, after});
      continue;
    }
    if (process.env.CLUB_VISUAL_STAND_GALLERY) {
      await openWorkspace("Club Facilities");
      for (let attempt = 0; attempt < 120; attempt++) {
        const ready = await send("Runtime.evaluate", { expression: `!!document.querySelector(".stadium-stand-quick-select button")`, returnByValue: true });
        if (ready.result.value) break;
        await new Promise(resolve => setTimeout(resolve, 500));
      }
      const selection = await send("Runtime.evaluate", { returnByValue: true, expression: `(() => {
        const button = document.querySelector('.stadium-stand-quick-select button');
        if (!button) return false;
        button.click(); return true;
      })()` });
      if (!selection.result.value) throw new Error("Stand selection unavailable");
      for (let attempt = 0; attempt < 120; attempt++) {
        const ready = await send("Runtime.evaluate", { expression: `!!document.querySelector(".stand-design-gallery")`, returnByValue: true });
        if (ready.result.value) break;
        await new Promise(resolve => setTimeout(resolve, 500));
      }
      const gallery = await send("Runtime.evaluate", { returnByValue: true, expression: `(() => {
        const gallery = document.querySelector('.stand-design-gallery');
        const card = document.querySelector('.ground-stand-card.stand-selected');
        return { visible: !!gallery && gallery.getBoundingClientRect().width > 0,
          width: gallery?.getBoundingClientRect().width ?? 0,
          cardWidth: card?.getBoundingClientRect().width ?? 0,
          options: gallery?.querySelectorAll('button').length ?? 0 };
      })()` });
      const result = gallery.result.value;
      if (!result.visible || result.options < 2 || result.width < result.cardWidth * .8)
        throw new Error("Stand design gallery did not open at usable width: " + JSON.stringify(result));
      const shot = await send("Page.captureScreenshot", { format: "png" });
      await writeFile(join(directory, `${name}-stand-gallery.png`), Buffer.from(shot.data, "base64"));
      console.log("Stand gallery passed", name, result);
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
      for (const section of (process.env.CLUB_VISUAL_SECTIONS ? process.env.CLUB_VISUAL_SECTIONS.split("|") : process.env.CLUB_LAYOUT_AUDIT ? ["Inbox", "Newsroom", "Club Archive", "Worldwide Clubs", "Squad", "Tactics", "Training", "Medical", "Data Analytics Centre", "Season Planner", "Fixtures", "International Football", "Calendar & Leave", "League Table", "Transfers", "Scouting", "Staff Database", "Club Staff", "Board", "Club Facilities", "Squad Succession", "Finances", "Kit Designer", "Youth Academy", "Worldwide Jobs", "Manager Career", "Manager Workspace", "In-Game Editor", "Settings"] : ["Inbox", "Newsroom", "Finances", "Squad", "Tactics", "Training", "Transfers", "Scouting", "Club Staff", "Fixtures"])) {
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
