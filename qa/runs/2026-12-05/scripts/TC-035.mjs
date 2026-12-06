import { chromium } from '@playwright/test';
import fs from 'fs';
const D='runs/2026-12-05/evidence/TC-035/';
const b = await chromium.launch();
const ctx = await b.newContext({viewport:{width:1280,height:800},locale:'uk-UA',timezoneId:'Europe/Kyiv',permissions:['geolocation'],geolocation:{latitude:50.4501,longitude:30.5234}});
await ctx.route('**://api.bigdatacloud.net/**', r=>r.fulfill({status:500,body:''}));
const p = await ctx.newPage();
const log=[];
p.on('console',m=>{if(['error','warning'].includes(m.type()))log.push('console.'+m.type()+': '+m.text())});
p.on('pageerror',e=>log.push('pageerror: '+e.message));
p.on('dialog',d=>{log.push('dialog: '+d.message());d.dismiss()});
p.on('requestfailed',r=>{const u=new URL(r.url());log.push('failed: '+u.host+u.pathname+' '+(r.failure()?.errorText))});
p.on('response',r=>{const u=new URL(r.url());if(r.status()>=300||u.host!=='localhost:8090')log.push('resp: '+u.host+u.pathname+' '+r.status())});
async function rec(n,label=''){
  const s=await p.evaluate(()=>({t:new Date().toString(),txt:document.body.innerText,sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth}));
  await p.screenshot({path:D+`step-${n}${label}.png`,fullPage:true});
  console.log(`=== STEP ${n}${label}\nTIME ${s.t}\nSCROLL ${s.sw}/${s.cw}\nTEXT\n${s.txt}\nLOG\n${log.join('\n')}\n`);
}
await p.goto('http://localhost:8090'); await p.waitForTimeout(1500); await rec(1);
await p.waitForTimeout(10000); await rec(2);
const inp=p.getByLabel('Назва міста');
await inp.fill('Львів'); await p.waitForTimeout(2500); await rec(3,'-search');
await p.getByText('Львівська область, Україна').first().click(); await p.waitForTimeout(5000); await rec(3);
console.log('BUTTONS', JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('button,a,[role=button],[role=option],li')].map(e=>e.innerText.trim().slice(0,80)))));
await b.close();
