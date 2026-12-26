import { spawn } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
const origin = "http://127.0.0.1:3248", port = 9348;
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next","start","-H","127.0.0.1","-p","3248"], {windowsHide:true,stdio:"ignore"});
const chrome = spawn(process.env.CLUB_CHROME_PATH || "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", ["--headless=new","--no-sandbox","--disable-gpu","--no-first-run",`--remote-debugging-port=${port}`,`--user-data-dir=${join(tmpdir(),"club-mobile-qa-"+process.pid)}`], {windowsHide:true,stdio:"ignore"});
let socket, seq=0; const pending=new Map();
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn) {for(let i=0;i<120;i++){try{if(await fn())return;}catch{} await pause(500);} throw Error("Timed out waiting for condition");}
async function send(method,params={}) {const id=++seq;return new Promise((resolve,reject)=>{pending.set(id,{resolve,reject});socket.send(JSON.stringify({id,method,params}));});}
async function evaluate(expression) {const r=await send("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value;}
async function click(text) {assert.ok(await evaluate(`(()=>{const b=[...document.querySelectorAll('button')].find(b=>b.innerText.trim().includes(${JSON.stringify(text)}));if(!b)return false;b.click();return true})()`),text);}
async function nav(label) {
  await evaluate(`document.querySelector('[aria-label="Open menu"]')?.click()`);
  await until(()=>evaluate(`!!document.querySelector('.sidebar-open')`));
  assert.ok(await evaluate(`(()=>{const b=[...document.querySelectorAll('.main-nav .nav-link')].find(b=>b.querySelector('span')?.textContent.trim()===${JSON.stringify(label)});if(!b)return false;b.closest('details').open=true;b.click();return true})()`),label);
}
try {
 await until(async()=> (await fetch(origin)).ok);
 await until(async()=> (await fetch(`http://127.0.0.1:${port}/json/list`)).ok);
 const targets=await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
 socket=new WebSocket(targets.find(t=>t.type==="page").webSocketDebuggerUrl);
 await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject;});
 socket.onmessage=e=>{const m=JSON.parse(e.data),p=pending.get(m.id);if(!p)return;pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result);};
 await send("Page.enable");
 await send("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await send("Emulation.setTouchEmulationEnabled",{enabled:true});
 await send("Page.navigate",{url:origin});
 await until(()=>evaluate("document.body.innerText.includes('New manager career')"));
 await click("New manager career");
 await until(()=>evaluate("document.body.innerText.includes('Choose your club')"));
 await click("Begin your career");
 await until(()=>evaluate("!!document.querySelector('.main-nav')"));
 await nav("Club Facilities");
 await until(()=>evaluate("!!document.querySelector('.stadium-scene-preview-poster')"));
 assert.equal(await evaluate("!!document.querySelector('.stadium-webgl-canvas')"),false);
 const target=await evaluate(`(()=>{const b=document.querySelector('[aria-label="Select north stand"]');if(!b)return null;b.scrollIntoView({block:'center',behavior:'instant'});const svg=b.ownerSVGElement, p=svg.createSVGPoint();p.x=500;p.y=210;const r=p.matrixTransform(svg.getScreenCTM());return {x:r.x,y:r.y}})()`);
 assert.ok(target, "North stand must be available");
 await send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[target]});
 await send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
 await until(()=>evaluate("document.querySelector('[aria-label=\"Select north stand\"]')?.getAttribute('aria-pressed') === 'true'"));
 assert.ok(await evaluate("!!document.querySelector('.stadium-stand-quick-select button[aria-pressed=true]')"));
 assert.equal(await evaluate("!!document.querySelector('.club-facilities-screen')"),true);
 await until(()=>evaluate("!!sessionStorage.getItem('the-club-tab-session-v1')"));
 await pause(2500);
 await send("Page.reload");
 await until(()=>evaluate("!!document.querySelector('.club-facilities-screen')"));
 await until(()=>evaluate("!!document.querySelector('.stadium-scene-preview-poster')"));
 console.log("Mobile stadium selection and same-tab reload passed");
 for(const label of ["Squad","Tactics","Squad Succession","Scouting","Worldwide Clubs","Staff Database","Medical","Club Archive","Newsroom","Finances","Club Staff","Board","Training","Transfers","Worldwide Jobs","Manager Career"]) {
   await nav(label); await pause(700);
   assert.equal(await evaluate("!!document.querySelector('.game-recovery')"),false,label);
   if(label==="Club Archive") {
     assert.ok(await evaluate(`(()=>{const b=[...document.querySelectorAll('.archive-workspace-tabs button')].find(x=>x.textContent.trim()==='Records');if(!b)return false;b.click();return true})()`));
     await until(()=>evaluate("!!document.querySelector('.archive-record-grid')"));
   }
   if(label==="Medical") assert.ok(await evaluate("!!document.querySelector('.medical-tabs')"));
   if(label==="Squad Succession") assert.ok(await evaluate("!!document.querySelector('.planning-target-list')"));
   console.log(label,await evaluate(`(()=>{const m=document.querySelector('main');return {heading:m?.querySelector('h1,h2')?.textContent,viewport:innerWidth,width:document.documentElement.scrollWidth,contentHeight:m?.scrollHeight,visibleHeight:m?.clientHeight}})()`));
 }
} finally {socket?.close();chrome.kill();server.kill();}

