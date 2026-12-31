import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
const origin = "http://127.0.0.1:3297", port = 9397;
const dir = "reports/player-performance-qa";
await mkdir(dir, { recursive: true });
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next","dev","-H","127.0.0.1","-p","3297"], { windowsHide:true, stdio:"ignore", env:{...process.env,NEXT_DIST_DIR:".next-player-performance-dev"} });
const chrome = spawn(process.env.CLUB_CHROME_PATH || "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", ["--headless=new","--no-sandbox","--disable-gpu","--no-first-run",`--remote-debugging-port=${port}`,`--user-data-dir=${join(tmpdir(),"club-performance-"+process.pid)}`], { windowsHide:true, stdio:"ignore" });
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
  const targets=await wait(async()=> (await fetch('http://127.0.0.1:'+port+'/json/list')).json());
  socket=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject});
  socket.onmessage=e=>{const m=JSON.parse(e.data),p=pending.get(m.id);if(!p)return;pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result)};
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
  await send('Page.navigate',{url:origin});
  await pause(2500); console.log("Home:",await evaluate("document.body.innerText.slice(0,1200)"));
  await click('New manager career');
  await wait(()=>evaluate("document.body.innerText.includes('Choose your club')"));
  await evaluate(`(() => {const b=[...document.querySelectorAll('button')].find(b=>b.textContent.includes('Begin your career'));b.click();})()`);
  await wait(()=>evaluate("!!document.querySelector('.club-navigation')"));
  await evaluate("(() => {const b=[...document.querySelectorAll('.club-rail-heading')].find(b=>b.textContent.trim()==='Squad');b.click()})()");

  await evaluate("Array.from(document.querySelectorAll('.club-rail-links button')).find(b=>b.textContent.trim()==='Squad').click()");
  await wait(()=>evaluate("!!document.querySelector('.squad-command-bar')"));
  await click("Squad List");
  await wait(()=>evaluate("!!document.querySelector('.squad-roster-table-player')"));
  await evaluate("(Array.from(document.querySelectorAll('.squad-roster-table-player')).find(b=>b.closest('tr')?.querySelector('.position-mid')) || document.querySelector('.squad-roster-table-player')).click()");
  await wait(()=>evaluate("!!document.querySelector('.performance-desk')"));
  console.log("Layout:",await evaluate("JSON.stringify(['.performance-modal','.performance-desk','.performance-hero','.performance-attribute'].map(s=>{const e=document.querySelector(s),c=getComputedStyle(e),r=e.getBoundingClientRect();return [s,r.width,r.height,c.padding,c.fontSize,c.width,c.maxWidth]}))"));
  await shot("profile-desktop");
  console.log("Roles:",await evaluate("document.querySelector('.performance-role-list')?.innerText"));
  console.log("Profile:",await evaluate("document.querySelector('.performance-desk').innerText.slice(0,450)"));
  await evaluate("(() => {const b=[...document.querySelectorAll('.performance-tabs button')].find(b=>b.textContent==='Club History');b.click()})()");
  await shot("history-desktop");
  await send("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await evaluate("document.querySelector('.performance-tabs button').click()");
  await shot("profile-mobile");
  console.log("Mobile:",await evaluate("({width:document.documentElement.scrollWidth,viewport:innerWidth})"));
} finally {socket?.close();chrome.kill();server.kill()}
