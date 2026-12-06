import { chromium } from '@playwright/test';
import fs from 'fs';
const D='runs/2026-12-06', E=`${D}/evidence/TC-017`;
fs.mkdirSync(E,{recursive:true});
const b = await chromium.launch();
const c = await b.newContext({viewport:{width:1280,height:800},timezoneId:'Europe/Kyiv',locale:'uk-UA',serviceWorkers:'allow'});
const p = await c.newPage();
let log=[];
p.on('console',m=>{if(['error','warning'].includes(m.type()))log.push('console.'+m.type()+': '+m.text())});
p.on('pageerror',e=>log.push('pageerror: '+e.message));
p.on('dialog',d=>{log.push('dialog: '+d.message());d.dismiss()});
p.on('requestfailed',r=>log.push('FAILED '+new URL(r.url()).host+new URL(r.url()).pathname+' '+r.failure()?.errorText));
const reqs=[];
p.on('response',r=>{const u=new URL(r.url());reqs.push(`${r.status()} ${u.host}${u.pathname}${u.search?'?'+u.search.slice(1):''}`)});
async function snap(n,label=''){
  const out={};
  out.time=await p.evaluate(()=>new Date().toString());
  out.text=await p.evaluate(()=>document.body.innerText);
  out.w=await p.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.clientWidth]);
  out.url=p.url();
  out.inputs=await p.evaluate(()=>[...document.querySelectorAll('input')].map(i=>i.value));
  await p.screenshot({path:`${E}/step-${n}${label}.png`,fullPage:true});
  out.log=log.splice(0); out.reqs=reqs.splice(0);
  console.log(`=== STEP ${n}${label}\n`+JSON.stringify(out,null,1));
}
async function search(q,n){
  const i=p.locator('input[type=search]');
  await i.fill('');
  await i.fill(q);
  await p.keyboard.press('Enter');
  await p.waitForTimeout(1500);
  await snap(n,'-1.5s');
  await p.waitForTimeout(3500);
  await snap(n);
}
await p.goto('http://localhost:8090');
await p.waitForTimeout(1500);
await snap(1);
await search('Qwxzvbnmkjh',2);
await search('Ффщщжжюю',3);
await search('Київ',4);
await b.close();
