import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
const origin = "http://127.0.0.1:3297", port = 9397;
const dir = "reports/density-stadium-review";
await mkdir(dir, { recursive: true });
process.env.NEXT_DIST_DIR=".next-stand-review-release";
process.env.CLUB_FREE_PREVIEW="1";
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next","start","-H","127.0.0.1","-p","3297"], { windowsHide:true, stdio:"inherit" });
const chrome = spawn(process.env.CLUB_CHROME_PATH || "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", ["--headless=new","--no-sandbox","--use-angle=swiftshader","--enable-unsafe-swiftshader","--no-first-run",`--remote-debugging-port=${port}`,`--user-data-dir=${join(tmpdir(),"club-identity-"+process.pid)}`], { windowsHide:true, stdio:"ignore" });
const pause = ms => new Promise(r => setTimeout(r,ms));
async function wait(fn) { for(let i=0;i<160;i++){ try { const v=await fn(); if(v)return v; } catch {} await pause(500); } throw Error("Timed out"); }
let socket, sequence=0;
const pending=new Map();
async function send(method,params={}) {
  const id=++sequence;
  return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{pending.delete(id);reject(Error(method+" timed out"));},60000);
    pending.set(id,{resolve:v=>{clearTimeout(timer);resolve(v)},reject:e=>{clearTimeout(timer);reject(e)}});
    socket.send(JSON.stringify({id,method,params}));
  });
}
async function evaluate(expression) {
  const r=await send("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});
  if(r.exceptionDetails)throw Error(r.exceptionDetails.text);
  return r.result.value;
}
async function click(label) {
  if(!await evaluate(`(() => {const b=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()===${JSON.stringify(label)}); if(!b)return false;b.click();return true})()`)) throw Error("Missing "+label);
}
async function shot(name) {
  await pause(900);
  const r=await send("Page.captureScreenshot",{format:"png",captureBeyondViewport:false});
  await writeFile(join(dir,name+".png"),Buffer.from(r.data,"base64"));
}
try {
  await wait(async()=> (await fetch(origin,{signal:AbortSignal.timeout(1000)})).ok);
  const targets=await wait(async()=> (await fetch(`http://127.0.0.1:${port}/json/list`)).json());
  socket=new WebSocket(targets.find(t=>t.type==="page").webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject});
  socket.onmessage=e=>{const m=JSON.parse(e.data),p=pending.get(m.id);if(!p)return;pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result)};
  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride",{width:1440,height:900,deviceScaleFactor:1,mobile:false});
  await send("Page.navigate",{url:origin});
  await wait(()=>evaluate("document.body.innerText.includes('New manager career')"));
  await click("New manager career");
  await wait(()=>evaluate("document.body.innerText.includes('Choose your club')"));
  await click("Begin your career");
  await wait(()=>evaluate("document.body.innerText.includes('Snapshot')"));
  async function workspace(label) {
    const find=()=>evaluate(`(() => {const b=[...document.querySelectorAll('.club-navigation button')].find(b=>(b.querySelector('span')?.textContent.trim()||b.textContent.trim())===${JSON.stringify(label)} && !b.classList.contains('club-rail-heading'));if(!b)return false;b.click();return true})()`);
    if(await find())return true;
    await evaluate("window.dispatchEvent(new Event('the-club-search'))");
    await pause(150);return await find();
  }
  if(!await workspace("Club Facilities"))throw Error("Missing Club Facilities");
  await wait(()=>evaluate("!!document.querySelector('.stadium-webgl-canvas')"));
  await pause(5000);
  await shot("corner-stadium");
  for (const label of ["Squad","Transfers","Staff Database","Tactics","Training"]) {
    if(!await workspace(label)){console.log(label,'unavailable');continue;}
    await pause(1200);
    console.log(label,await evaluate(`(() => {const m=document.querySelector('main');return {height:m?.clientHeight,content:m?.scrollHeight,tables:[...m.querySelectorAll('.transfer-table-scroll,.squad-roster-table-wrap,.staff-table-scroll')].map(t=>({height:t.clientHeight,content:t.scrollHeight}))}})()`));
    await shot(label.toLowerCase().replaceAll(' ','-'));
  }
  console.log("Workspace screenshots captured");

} finally {socket?.close();chrome.kill();server.kill()}

