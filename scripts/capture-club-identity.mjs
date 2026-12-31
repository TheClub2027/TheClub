import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
const origin = "http://127.0.0.1:3257", port = 9357;
const dir = "reports/club-green-preview";
await mkdir(dir, { recursive: true });
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next","start","-H","127.0.0.1","-p","3257"], { windowsHide:true, stdio:"ignore" });
const chrome = spawn(process.env.CLUB_CHROME_PATH || "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", ["--headless=new","--no-sandbox","--disable-gpu","--no-first-run",`--remote-debugging-port=${port}`,`--user-data-dir=${join(tmpdir(),"club-identity-"+process.pid)}`], { windowsHide:true, stdio:"ignore" });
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
  await wait(async()=> (await fetch(origin)).ok);
  const targets=await wait(async()=> (await fetch(`http://127.0.0.1:${port}/json/list`)).json());
  socket=new WebSocket(targets.find(t=>t.type==="page").webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject});
  socket.onmessage=e=>{const m=JSON.parse(e.data),p=pending.get(m.id);if(!p)return;pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result)};
  await send("Page.enable");
  for(const [device,width,height] of [["desktop",1440,900],["mobile",390,844]]){
    await send("Emulation.setDeviceMetricsOverride",{width,height,deviceScaleFactor:1,mobile:device==="mobile"});
    await send("Storage.clearDataForOrigin",{origin,storageTypes:"local_storage,indexeddb,session_storage"});
    await send("Page.navigate",{url:origin});
    await wait(()=>evaluate("document.body.innerText.includes('New manager career')"));
    await click("New manager career");
    await wait(()=>evaluate("document.body.innerText.includes('Choose your club')"));
    await evaluate(`(() => {const b=[...document.querySelectorAll('button')].find(b=>b.textContent.includes('Begin your career'));if(!b)return false;b.click();return true})()`);
    await wait(()=>evaluate("!!document.querySelector('.club-navigation')"));
    await shot(device+"-headquarters");
    if(device === "mobile") {
      await evaluate(`document.querySelector('[aria-label="Open navigation"]').click()`);
    }
    await evaluate(`(() => {const b=[...document.querySelectorAll('.club-rail-heading')].find(b=>b.textContent.trim()==='Matchday');if(!b)return false;b.click();return true})()`);
    await shot(device+"-navigation");
    await click("Tactics");
    await wait(()=>evaluate("!!document.querySelector('.tactics-layout') || document.body.innerText.includes('Starting XI')"));
    await shot(device+"-tactics");
    if(device === "mobile") {
      await evaluate(`document.querySelector('[aria-label="Open navigation"]').click()`);
    }
    await evaluate(`(() => {const b=[...document.querySelectorAll('.club-rail-heading')].find(b=>b.textContent.trim()==='Club');if(!b)return false;if(b.getAttribute('aria-expanded')!=='true')b.click();return true})()`);
    await click("Newsroom");
    await wait(()=>evaluate("!!document.querySelector('.newsroom-page')"));
    await shot(device+"-newsroom");
  }
} finally {socket?.close();chrome.kill();server.kill()}
