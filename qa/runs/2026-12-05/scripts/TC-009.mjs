import { chromium } from '@playwright/test';
import fs from 'fs';
const D='runs/2026-12-05/evidence/TC-009/';
const b = await chromium.launch(); const c = await b.newContext({viewport:{width:1280,height:800},timezoneId:'Europe/Kyiv',locale:'uk-UA'});
const p = await c.newPage();
const logs=[]; p.on('console',m=>{if(['error','warning'].includes(m.type()))logs.push('console '+m.type()+': '+m.text())});
p.on('pageerror',e=>logs.push('pageerror: '+e.message)); p.on('dialog',d=>{logs.push('dialog: '+d.message());d.dismiss()});
p.on('response',r=>{if(r.status()>=300||r.status()<200){const u=new URL(r.url());logs.push('http '+r.status()+' '+u.host+u.pathname)}});
p.on('requestfailed',r=>{const u=new URL(r.url());logs.push('failed '+u.host+u.pathname)});
const reqs=[]; p.on('request',r=>{const u=new URL(r.url()); if(u.host!=='localhost:8090')reqs.push(u.host+u.pathname)});
async function snap(n){
  await p.screenshot({path:D+`step-${n}.png`,fullPage:true});
  const o=await p.evaluate(()=>({t:new Date().toString(),txt:document.body.innerText,sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth}));
  console.log(`=== STEP ${n} ===\nDevice time: ${o.t}\nscrollWidth ${o.sw} clientWidth ${o.cw}\n${o.txt}\nlogs: ${JSON.stringify(logs)}\next reqs: ${JSON.stringify([...new Set(reqs)])}`);
}
await p.goto('http://localhost:8090'); await p.waitForTimeout(1500); await snap(1);
const inp=p.locator('input').first();
await inp.fill('Київ'); await inp.press('Enter'); await p.waitForTimeout(3000); await snap('2a-results');
await p.locator('a',{hasText:'Місто Київ, Україна'}).first().click(); await p.waitForTimeout(4000); await snap(2);
console.log('URL',p.url());
await p.getByText('До пошуку').first().click(); await p.waitForTimeout(1500); await snap('3-search-page');
await p.locator('input').first().fill('Токіо'); await p.locator('input').first().press('Enter'); await p.waitForTimeout(3000); await snap('3a-results');
await p.locator('a',{hasText:'Японія'}).first().click(); await p.waitForTimeout(4000); await snap(3);
console.log('URL',p.url());
await b.close();
