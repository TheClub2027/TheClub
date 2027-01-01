import { spawn } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const origin = process.env.CLUB_QA_ORIGIN || "http://127.0.0.1:3269";
const server = process.env.CLUB_QA_ORIGIN ? null : spawn(process.execPath,
  ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "3269"],
  { env: { ...process.env, CLUB_FREE_PREVIEW: "1" }, windowsHide: true, stdio: "inherit" });
const port = 9378;
const chrome = spawn(process.env.CLUB_CHROME_PATH || "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  ["--headless=new", "--no-sandbox", "--disable-gpu", "--no-first-run", "--remote-debugging-port=" + port,
    "--user-data-dir=" + join(tmpdir(), "club-laptop-qa-" + process.pid)], { windowsHide: true, stdio: "ignore" });
let socket, sequence = 0;
const pending = new Map();
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
async function send(method, params = {}) {
  const id = ++sequence;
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
async function until(fn) {
  for (let i = 0; i < 180; i++) {
    try { if (await fn()) return; } catch {}
    await delay(500);
  }
  throw Error("Timed out: " + fn);
}
async function click(text) {
  if (!await evaluate("(()=>{const b=[...document.querySelectorAll('button')].find(b=>b.innerText.trim()===" + JSON.stringify(text) + ");if(!b)return false;b.click();return true})()")) throw Error("Missing " + text);
}
async function navigate(label) {
  await evaluate("window.dispatchEvent(new Event('the-club-search'))");
  await until(() => evaluate("!!document.querySelector('.club-rail-search-results button')"));
  const found = await evaluate("(()=>{const b=[...document.querySelectorAll('.club-rail-search-results button')].find(b=>b.textContent.trim()===" + JSON.stringify(label) + ");if(!b)return false;b.click();return true})()");
  if (!found) throw Error("Missing navigation " + label);
  await delay(600);
}
async function measure(label, width, height) {
  const metrics = await evaluate(`(()=>{const m=document.querySelector('main.content-area');const rect=e=>e?{w:Math.round(e.getBoundingClientRect().width),h:Math.round(e.getBoundingClientRect().height)}:null;return {viewport:[innerWidth,innerHeight],documentWidth:document.documentElement.scrollWidth,main:rect(m),scroll:m?[m.scrollWidth-m.clientWidth,m.scrollHeight-m.clientHeight]:null,children:m?[...m.children].slice(0,8).map(e=>[e.className?.toString().slice(0,65),rect(e)]):[]}})()`);
  console.log(label, width, height, JSON.stringify(metrics));
  if (process.env.CLUB_QA_LAYOUT_DEBUG === "1" && ["Club Facilities","Newsroom"].includes(label)) {
    console.log("Layout details", await evaluate(`(()=>{const s=['main.content-area','.club-facilities-screen','.stadium-layout','.stadium-preview-panel','.architect-controls','.newsroom-page','.news-feed-panel'];return s.map(x=>{const e=document.querySelector(x);if(!e)return null;const c=getComputedStyle(e),r=e.getBoundingClientRect();return [x,Math.round(r.height),e.clientHeight,e.scrollHeight,c.display,c.flex,c.overflow,c.minHeight,c.height,e.className.toString().slice(0,80)]})})()`));
  }
  const shot = await send("Page.captureScreenshot", { format: "png" });
  await writeFile("reports/laptop-layout/" + width + "-" + label.toLowerCase().replaceAll(" ", "-") + ".png", Buffer.from(shot.data, "base64"));
}
try {
  await until(async () => (await fetch(origin)).ok);
  await until(async () => (await fetch("http://127.0.0.1:" + port + "/json/list")).ok);
  const targets = await (await fetch("http://127.0.0.1:" + port + "/json/list")).json();
  socket = new WebSocket(targets.find(t => t.type === "page").webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  socket.onmessage = event => {
    const message = JSON.parse(event.data), request = pending.get(message.id);
    if (request) { pending.delete(message.id); message.error ? request.reject(Error(message.error.message)) : request.resolve(message.result); }
  };
  await mkdir("reports/laptop-layout", { recursive: true });
  await send("Emulation.setDeviceMetricsOverride", { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: origin });
  await until(() => evaluate("document.body.innerText.includes('New manager career')"));
  if (process.env.CLUB_QA_REVIEW_CSS === "1") {
    const css = await readFile("src/app/workspace-density-review.css", "utf8");
    await evaluate("(()=>{const s=document.createElement('style');s.textContent=" + JSON.stringify(css) + ";document.body.appendChild(s)})()");
  }
  if (process.env.CLUB_QA_EDITOR_ONLY === "1") {
    await click("Editor");
    await until(() => evaluate("document.body.innerText.includes('Open Pre-Game Editor')"));
    if (await evaluate("!!document.querySelector('.start-copy')")) throw Error("Landing banner shown over editor");
    await click("Open Pre-Game Editor");
    await until(() => evaluate("!!document.querySelector('.editor-toolbar')"));
    const metrics = await evaluate("(()=>{const p=document.querySelector('.landing-tool-panel'),t=document.querySelector('.editor-toolbar');return {viewport:[innerWidth,innerHeight],panel:p.getBoundingClientRect().toJSON(),toolbar:t.getBoundingClientRect().toJSON()}})()");
    console.log("Pre-game editor", JSON.stringify(metrics));
    if (metrics.toolbar.top >= metrics.viewport[1]) throw Error("Editor toolbar below viewport");
    await click("Players");
    await until(() => evaluate("!!document.querySelector('.editor-world-directory')"));
    await evaluate("document.querySelector('.editor-world-player-list button').click()");
    await until(() => evaluate("!!document.querySelector('.editor-player-form')"));
    const form = await evaluate("(()=>{const e=document.querySelector('.editor-player-form');return {top:e.getBoundingClientRect().top, width:e.getBoundingClientRect().width}})()");
    if (form.top >= 768) throw Error("Player editor below viewport: " + JSON.stringify(form));
    await mkdir("reports/laptop-layout", { recursive: true });
    const shot = await send("Page.captureScreenshot", { format: "png" });
    await writeFile("reports/laptop-layout/1366-editor.png", Buffer.from(shot.data, "base64"));
    console.log("Editor entry, directory and player form passed", JSON.stringify(form));
  } else {
  await click("New manager career");
  await until(() => evaluate("document.body.innerText.includes('Choose your club')"));
  await click("Begin your career");
  await until(() => evaluate("!!document.querySelector('.club-navigation')"));
  if (process.env.CLUB_QA_LAYOUT_TARGETS === "1") {
    for (const [width,height] of [[1366,768],[1280,720]]) {
      await send("Emulation.setDeviceMetricsOverride", {width,height,deviceScaleFactor:1,mobile:false});
      for (const label of ["Newsroom","Tactics","Inbox"]) {
        await navigate(label);
        await measure(label,width,height);
        console.log("Target details", label, await evaluate(`(()=>{const selectors=['.news-story-list','.news-story-row','.news-story-content','.news-story-row h3','.next-sheet-xi-grid','.next-sheet-row','.manager-inbox-page','.inbox-workspace','.inbox-message-row','.inbox-reading-pane'];return selectors.map(s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect(),c=getComputedStyle(e);return [s,Math.round(r.width),Math.round(r.height),e.scrollHeight,e.clientHeight,c.gridTemplateAreas,c.display]})})()`));
        if (label === "Inbox") {
          const subject = await evaluate("(()=>{const r=document.querySelectorAll('.inbox-message-row')[1];if(!r)return '';const t=r.textContent.trim();r.click();return t})()");
          if (!subject) throw Error("No second inbox message");
          await until(() => evaluate("document.querySelector('.inbox-reading-pane h2')?.textContent.trim().toLowerCase() === " + JSON.stringify(subject.toLowerCase())));
          if (await evaluate("!!document.querySelector('.inbox-message-row p')")) throw Error("Inbox list includes message body");
        }
      }
    }
  } else
  if (process.env.CLUB_QA_STAFF_ONLY === "1") {
    await send("Emulation.setDeviceMetricsOverride", { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
    await navigate("Club Staff");
    await until(() => evaluate("!!document.querySelector('.staff-roster-table')"));
    if (!await evaluate("document.querySelectorAll('.staff-roster-table .staff-portrait-art').length === 0")) throw Error("Portrait in staff table");
    await evaluate("document.querySelector('.staff-roster-table .staff-profile-link').click()");
    await until(() => evaluate("!!document.querySelector('.staff-profile-dialog .staff-portrait-art')"));
    await evaluate("document.querySelector('.staff-profile-dialog button').click()");
    await until(() => evaluate("!document.querySelector('.staff-profile-dialog')"));
    await evaluate("document.querySelector('.staff-roster-table .staff-duty-button').click()");
    await until(() => evaluate("!!document.querySelector('.staff-roster-table .staff-duty-panel')"));
    await evaluate("document.querySelector('.staff-roster-table .staff-duty-button').click()");
    await measure("Club Staff", 1366, 768);
    console.log("Staff directory, profile portrait and responsibilities passed");
  } else {
  if (process.env.CLUB_QA_CSS_OVERLAY === "1") {
    const css = await readFile("src/app/laptop-density.css", "utf8");
    await evaluate("(()=>{const s=document.createElement('style');s.textContent=" + JSON.stringify(css) + ";document.head.appendChild(s)})()");
  }
  for (const [width, height] of process.env.CLUB_QA_FINAL === "1" ? [[1366,768],[1280,720]] : process.env.CLUB_QA_REVIEW_CSS === "1" ? [[1366,768],[1280,720]] : [[1366,768],[1280,720],[1440,900]]) {
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
    for (const label of process.env.CLUB_QA_LAYOUT_DEBUG === "1" ? ["Newsroom","Club Facilities"] : process.env.CLUB_QA_FINAL === "1" ? ["Overview", "Tactics", "Newsroom", "Club Facilities", "Club Staff", "Inbox"] : ["Overview", "Tactics", "Squad", "Transfers", "Training", "Newsroom", "Club Facilities", "Club Staff", "Inbox"]) {
      await navigate(label);
      await measure(label, width, height);
    }
  }
  }
  }
} finally { socket?.close(); chrome.kill(); server?.kill(); }
