import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
const appPort=3287, debugPort=9387;
const server=spawn(process.execPath,["node_modules/next/dist/bin/next","start","-H","127.0.0.1","-p",String(appPort)],{env:{...process.env,NEXT_DIST_DIR:".next-signage-review",CLUB_FREE_PREVIEW:"1"},windowsHide:true,stdio:"ignore"});
const chrome=spawn(process.env.CLUB_CHROME_PATH||"C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",["--headless=new","--no-sandbox","--enable-unsafe-swiftshader","--no-first-run","--disable-crash-reporter",`--remote-debugging-port=${debugPort}`,`--user-data-dir=${join(tmpdir(),"club-sign-review-"+process.pid)}`],{windowsHide:true,stdio:"ignore"});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn){for(let i=0;i<150;i++){try{const v=await fn();if(v)return v;}catch{}await sleep(500);}throw Error("Timed out waiting for browser state");}
let socket, sequence=0; const pending=new Map();
async function send(method,params={}){const id=++sequence;return new Promise((resolve,reject)=>{const timer=setTimeout(()=>{pending.delete(id);reject(Error(method+" timed out"));},60000);pending.set(id,{resolve:v=>{clearTimeout(timer);resolve(v)},reject:e=>{clearTimeout(timer);reject(e)}});socket.send(JSON.stringify({id,method,params}));});}
async function evaluate(expression){const r=await send("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value;}
async function click(text){return evaluate(`(()=>{const b=[...document.querySelectorAll('button')].find(b=>b.innerText.trim().includes(${JSON.stringify(text)}));if(!b)return false;b.click();return true})()`);}
try {
 await until(async()=> (await fetch("http://127.0.0.1:"+appPort)).ok);
 const targets=await until(async()=>await (await fetch("http://127.0.0.1:"+debugPort+"/json/list")).json());
 socket=new WebSocket(targets.find(t=>t.type==="page").webSocketDebuggerUrl);
 await new Promise((r,j)=>{socket.onopen=r;socket.onerror=j;});
 socket.onmessage=e=>{const m=JSON.parse(e.data),p=pending.get(m.id);if(!p)return;pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result);};
 await send("Page.enable"); await send("Emulation.setDeviceMetricsOverride",{width:1600,height:950,deviceScaleFactor:1,mobile:false});
 await send("Page.navigate",{url:"http://127.0.0.1:"+appPort});
 await until(()=>evaluate("document.body.innerText.includes('New manager career')")); await click("New manager career");
 await until(()=>evaluate("document.body.innerText.includes('Choose your club')")); await click("Begin your career");
 await until(()=>evaluate("!!document.querySelector('.main-nav, .club-navigation')"));
 await evaluate(`(()=>{const close=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Close search');close?.click();const h=[...document.querySelectorAll('.club-rail-heading')].find(b=>b.textContent.trim()==='Club');if(h?.getAttribute('aria-expanded')==='false')h.click();})()`); await sleep(500);
 const opened=await evaluate(`(()=>{const b=[...document.querySelectorAll('button')].find(b=>b.querySelector('span')?.textContent.trim()==='Club Facilities');if(!b)return false;const d=b.closest('details');if(d)d.open=true;b.click();return true})()`);
 if(!opened)throw Error("Club Facilities navigation missing");
 await until(()=>evaluate("!!document.querySelector('.club-facilities-screen')"));
 await sleep(10000);
 const state=await evaluate(`({canvas:!!document.querySelector('.stadium-webgl-canvas'),poster:!!document.querySelector('.stadium-scene-preview-poster'),texture:document.querySelector('[data-texture-status]')?.getAttribute('data-texture-status'),title:document.title})`);
 console.log("Stadium view",state);
 await mkdir("reports/stadium-runtime-review",{recursive:true});
 const shot=await send("Page.captureScreenshot",{format:"png",captureBeyondViewport:false});
 await writeFile("reports/stadium-runtime-review/facilities.png",Buffer.from(shot.data,"base64"));
 for(let i=0;i<5;i++){await evaluate("document.querySelector('[aria-label=\"Zoom in\"]')?.click()");await sleep(180);}
 await sleep(1500);
 const detail=await send("Page.captureScreenshot",{format:"png",captureBeyondViewport:false});
 await writeFile("reports/stadium-runtime-review/facilities-zoom.png",Buffer.from(detail.data,"base64"));
} finally {socket?.close();chrome.kill();server.kill();}
