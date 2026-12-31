import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
const origin = "http://127.0.0.1:3271", port = 9371;
const dir = "reports/workspace-review-20261227";
await mkdir(dir, { recursive: true });
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next","dev","--webpack","-H","127.0.0.1","-p","3271"], { windowsHide:true, stdio:"ignore", env:{...process.env,NEXT_DIST_DIR:".next-review-workspaces-20261227"} });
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
  const targets=await wait(async()=> (await fetch('http://127.0.0.1:'+port+'/json/list')).json());
  socket=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject});
  socket.onmessage=e=>{const m=JSON.parse(e.data),p=pending.get(m.id);if(!p)return;pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result)};
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
  await send('Page.navigate',{url:origin});
  await wait(()=>evaluate("document.body.innerText.includes('New manager career')"));
  await click('New manager career');
  await wait(()=>evaluate("document.body.innerText.includes('Choose your club')"));
  await evaluate(`(() => {const b=[...document.querySelectorAll('button')].find(b=>b.textContent.includes('Begin your career'));b.click();})()`);
  await wait(()=>evaluate("!!document.querySelector('.club-navigation')"));


  const nav = async label => {
    return await evaluate("(() => {const b=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==="+JSON.stringify(label)+");if(!b)return false;b.click();return true;})()");
  };
  for (const [group,label] of [["Squad","Squad"]]) {
    let found=label === group ? await evaluate(`(() => {const b=[...document.querySelectorAll(".club-rail-heading")].find(b=>b.textContent.trim()===${JSON.stringify(group)});if(!b)return false;if(b.getAttribute("aria-expanded")!=="true")b.click();return true;})()`) : await nav(label);
    if(label===group && found){await pause(300);found=await evaluate(`(() => {const b=[...document.querySelectorAll(".club-rail-links button")].find(b=>b.textContent.trim()===${JSON.stringify(label)});if(!b)return false;b.click();return true;})()`);}
    if(!found){ await nav(group); await pause(250); found=await nav(label); }
    if(!found){console.log("Navigation not found",label);continue;}
    await pause(1700);
    console.log(label,await evaluate("({title:document.querySelector('.content-area h1')?.textContent,width:document.documentElement.scrollWidth,viewport:innerWidth})"));
    await shot(label.toLowerCase().replaceAll(" ","-"));
    if(label==="Transfers") console.log("row metrics",await evaluate(`(() => {let r=document.querySelector('.transfer-table tbody tr'), c=r?.querySelector('td'), a=r?.querySelector('.transfer-action-stack');return [r,c,a].map(x=>x&&[x.getBoundingClientRect().height,getComputedStyle(x).display,getComputedStyle(x).minHeight,getComputedStyle(x).padding])})()`));
    if(label==="Club Facilities"){ console.log("stadium layout",await evaluate(`(() => {let x=document.querySelector(".stadium-layout");return [x?.className,getComputedStyle(x).gridTemplateColumns]})()`)); await click("Gallery · designs first"); await pause(500); await evaluate(`document.querySelector(".stand-editor-layout-picker")?.scrollIntoView({block:"start"})`); await shot("stadium-gallery"); await click("Workbench · controls first"); await pause(500); await shot("stadium-workbench"); }
    if(label==="Training"){for(const [button,file] of [["Team training","training-team"],["Individual training","training-individual"],["Training calendar","training-calendar"]]){await click(button);await pause(400);await shot(file);}}
    if(label==="Tactics"){await click("Without the ball");await pause(500);await shot("tactics-off-ball");await click("Identity & philosophy");await pause(500);await shot("tactics-identity");}
    if(label==="Squad"){await evaluate(`(() => {const b=[...document.querySelectorAll(".squad-roster-table-player")].find(b=>b.textContent.trim().split(" ").length>=2);if(b)b.click();})()`);await pause(600);await shot("own-player-profile");}
    if(label==="Worldwide Jobs"){await click("Managers");await pause(500);await shot("managers");}
  }
} finally {socket?.close();chrome.kill();server.kill()}
