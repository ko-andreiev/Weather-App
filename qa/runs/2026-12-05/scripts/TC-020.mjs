import { chromium } from '@playwright/test';
import fs from 'fs';
const D='runs/2026-12-05/evidence/TC-020';
const b = await chromium.launch();
const c = await b.newContext({viewport:{width:1280,height:800},locale:'uk-UA',timezoneId:'Europe/Kyiv'});
let fail=true;
await c.route(/geocoding-api\.open-meteo\.com|photon\.komoot\.io/, r=> fail ? r.fulfill({status:500, body:'error'}) : r.continue());
const p = await c.newPage();
let log=[];
p.on('console', m=>{ if(['error','warning'].includes(m.type())) log.push('console '+m.type()+': '+m.text()); });
p.on('pageerror', e=>log.push('pageerror: '+e.message));
p.on('dialog', d=>{log.push('dialog: '+d.message()); d.dismiss();});
p.on('response', r=>{ if(r.status()>=300 && !/\.(js|css)$/.test(r.url())){const u=new URL(r.url()); log.push('net '+r.status()+' '+u.host+u.pathname);} });
p.on('requestfailed', r=>{const u=new URL(r.url()); log.push('reqfailed '+u.host+u.pathname);});
p.on('request', r=>{const u=new URL(r.url()); if(/open-meteo|photon/.test(u.host)) log.push('req '+u.host+u.pathname);});
async function rec(n, suffix=''){
  await p.screenshot({path:`${D}/step-${n}${suffix}.png`, fullPage:true});
  const o = await p.evaluate(()=>({t:new Date().toString(), txt:document.body.innerText, sw:document.documentElement.scrollWidth, cw:document.documentElement.clientWidth}));
  console.log(`=== step ${n}${suffix}\nDevice time: ${o.t}\nscrollWidth ${o.sw} clientWidth ${o.cw}\n${o.txt}\nLOG:\n${log.join('\n')}`);
  log=[];
}
await p.goto('http://localhost:8090'); await p.waitForTimeout(1500); await rec(1);
const inp = p.locator('input').first();
await inp.fill('Київ'); await inp.press('Enter'); await p.waitForTimeout(3000); await rec(2);
fail=false; log.push('(service switched to working)'); await rec(3);
const retry = p.getByRole('button',{name:/спробувати|повторити|ще раз|retry/i}).first();
console.log('retry buttons:', await retry.count(), await p.getByRole('button').allInnerTexts());
if(await retry.count()){ await retry.click(); await p.waitForTimeout(3000); }
await rec(4);
await b.close();
