import { chromium } from '@playwright/test';
import fs from 'fs';
const D='runs/2026-12-06/evidence/TC-042';
const b = await chromium.launch();
const c = await b.newContext({viewport:{width:1280,height:800},timezoneId:'Europe/Kyiv',locale:'uk-UA'});
const p = await c.newPage();
let log=[];
p.on('console',m=>{if(['error','warning'].includes(m.type()))log.push('console.'+m.type()+': '+m.text())});
p.on('pageerror',e=>log.push('pageerror: '+e.message));
p.on('dialog',d=>{log.push('dialog: '+d.message());d.dismiss()});
p.on('response',r=>{const u=new URL(r.url());if(r.status()>=400)log.push('NET '+r.status()+' '+u.host+u.pathname)});
p.on('requestfailed',r=>{const u=new URL(r.url());log.push('NETFAIL '+u.host+u.pathname)});
const reqs=[];
p.on('request',r=>{const u=new URL(r.url());if(u.host!=='localhost:8090')reqs.push(u.host+u.pathname)});
async function snap(n){
  await p.screenshot({path:`${D}/step-${n}.png`,fullPage:true});
  const o=await p.evaluate(()=>({t:new Date().toString(),txt:document.body.innerText,sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,
    items:[...document.querySelectorAll('li,[role=option],[role=listitem],button,a')].map(e=>e.tagName+'|'+e.innerText.replace(/\n/g,' // '))}));
  const out=`## Step ${n}\nDevice time: ${o.t}\nscrollWidth=${o.sw} clientWidth=${o.cw}\nTEXT:\n${o.txt}\nITEMS:\n${o.items.join('\n')}\nLOG:\n${log.join('\n')}\nEXT REQS so far:\n${reqs.join('\n')}\n\n`;
  fs.appendFileSync('runs/2026-12-06/scripts/TC-042.raw.txt',out);log=[];
}
fs.writeFileSync('runs/2026-12-06/scripts/TC-042.raw.txt','');
await p.goto('http://localhost:8090');await p.waitForTimeout(1500);await snap(1);
let n=2;
for(const q of ['Tokyo','London','Paris','Kyiv']){
  const inp=p.locator('input[type=search]');
  await inp.fill('');await inp.fill(q);await inp.press('Enter');
  await p.waitForTimeout(4000);await snap(n++);
}
await b.close();
