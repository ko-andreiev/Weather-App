import { chromium } from '@playwright/test';
import fs from 'fs';
const D='runs/2026-12-06', E=`${D}/evidence/TC-026`;
const b = await chromium.launch();
const c = await b.newContext({viewport:{width:1280,height:800},locale:'uk-UA',timezoneId:'Europe/Kyiv'});
const p = await c.newPage();
let log=[];
p.on('console',m=>{ if(['error','warning'].includes(m.type())) log.push(`console ${m.type()}: ${m.text()}`)});
p.on('pageerror',e=>log.push('pageerror: '+e.message));
p.on('dialog',d=>{log.push('dialog: '+d.message()); d.dismiss()});
p.on('response',r=>{ const u=new URL(r.url()); if(r.status()>=300||r.status()===0) log.push(`resp ${r.status()} ${u.host}${u.pathname}`)});
p.on('requestfailed',r=>{const u=new URL(r.url()); log.push(`failed ${u.host}${u.pathname} ${r.failure()?.errorText}`)});
p.on('request',r=>{const u=new URL(r.url()); if(!/\.(js|css|woff2)$/.test(u.pathname)) log.push(`req ${u.host}${u.pathname}`)});
async function rec(n,label=''){
  await p.waitForTimeout(500);
  await p.screenshot({path:`${E}/step-${n}${label}.png`,fullPage:true});
  const o = await p.evaluate(()=>({t:new Date().toString(),txt:document.body.innerText,sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth}));
  console.log(`\n===== STEP ${n}${label} =====\nTime: ${o.t}\nscrollWidth ${o.sw} clientWidth ${o.cw}\n${o.txt}\n-- log:\n${log.join('\n')}`);
  log=[];
}
// 1
await p.goto('http://localhost:8090'); await p.waitForLoadState('networkidle'); await rec(1);
// 2
const inp = p.locator('input').first();
await inp.fill('Honolulu'); await inp.press('Enter');
await p.getByText('Знайдено').waitFor({timeout:15000}); await rec(2,'-results');
await p.getByText('Гаваї, США').first().click();
await p.waitForLoadState('networkidle'); await p.waitForTimeout(3000); await rec(2);
// 3
const fav = p.getByRole('button',{name:/Додати в обрані/}).first();
await fav.click(); await rec(3);
// 4
await c.route(u=>u.hostname==='api.open-meteo.com', r=>r.fulfill({status:500,body:'Internal Server Error'}));
await rec(4);
// 5
await p.reload(); await p.waitForLoadState('networkidle'); await rec(5,'-reload');
console.log('URL after reload:', p.url());
await p.getByText('До пошуку').first().click();
await p.waitForTimeout(1500); console.log('URL:', p.url()); await rec(5,'-home');
await p.getByText('Гонолулу').first().click();
await p.waitForTimeout(4000); console.log('URL:', p.url()); await rec(5);
await b.close();
