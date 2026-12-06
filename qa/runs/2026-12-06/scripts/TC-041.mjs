import { chromium } from '@playwright/test';
import fs from 'fs';
const D='runs/2026-12-06', E=`${D}/evidence/TC-041`;
const b = await chromium.launch();
const c = await b.newContext({viewport:{width:1280,height:800},locale:'uk-UA',timezoneId:'Europe/Kyiv',serviceWorkers:'block'});
const p = await c.newPage();
let log=[];
p.on('console', m=>{ if(['error','warning'].includes(m.type())) log.push('console.'+m.type()+': '+m.text()); });
p.on('pageerror', e=>log.push('pageerror: '+e.message));
p.on('dialog', d=>{log.push('dialog: '+d.message()); d.dismiss();});
p.on('requestfailed', r=>log.push('FAILED '+r.url().split('?')[0]));
p.on('response', r=>{ const u=new URL(r.url()); if(u.host!=='localhost:8090'||r.status()>=300) log.push(`${r.status()} ${u.host}${u.pathname}`); });
const out=[];
async function rec(n, action, suffix=''){
  await p.screenshot({path:`${E}/step-${n}${suffix}.png`, fullPage:true});
  const o = {n, action, time: await p.evaluate(()=>new Date().toString()),
    text: await p.evaluate(()=>document.body.innerText),
    w: await p.evaluate(()=>[document.documentElement.scrollWidth, document.documentElement.clientWidth]),
    inputVal: await p.evaluate(()=>document.querySelector('input')?.value),
    log: log.splice(0)};
  out.push(o);
}
await p.goto('http://localhost:8090'); await p.waitForTimeout(1500);
await rec(1,'Opened http://localhost:8090');
for (const [n,q] of [[2,'Kiev'],[3,'Kharkov'],[4,'Tokio']]) {
  const inp = p.locator('input').first();
  await inp.fill(''); await inp.fill(q); await inp.press('Enter');
  await p.waitForTimeout(3000);
  await rec(n,`Typed «${q}» into search field and pressed Enter, waited 3 s`);
}
fs.writeFileSync(`${D}/scripts/TC-041-raw.json`, JSON.stringify(out,null,1));
await b.close();
for (const o of out) console.log('=== STEP',o.n,o.action,'\nTIME',o.time,'\nINPUT',o.inputVal,'\nW',o.w,'\nLOG',o.log,'\n'+o.text);
