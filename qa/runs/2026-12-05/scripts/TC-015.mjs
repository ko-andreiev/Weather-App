import { chromium } from '@playwright/test';
import fs from 'fs';
const D='runs/2026-12-05', EV=`${D}/evidence/TC-015`, PROF=`${D}/profiles/TC-015`;
fs.rmSync(PROF,{recursive:true,force:true}); fs.mkdirSync(EV,{recursive:true});
const log=[]; const out=(s)=>{console.log(s);log.push(s)};
const opts={headless:true,viewport:{width:1280,height:800},locale:'uk-UA',timezoneId:'Europe/Kyiv'};
let ctx,page,cons=[],bad=[],dialogs=[];
async function launch(){
  ctx=await chromium.launchPersistentContext(PROF,opts);
  page=ctx.pages()[0]||await ctx.newPage(); cons=[];bad=[];dialogs=[];
  page.on('console',m=>{if(['error','warning'].includes(m.type()))cons.push(m.type()+': '+m.text())});
  page.on('pageerror',e=>cons.push('pageerror: '+e.message));
  page.on('dialog',d=>{dialogs.push(d.message());d.dismiss()});
  page.on('response',r=>{if(r.status()>=300||r.status()<200){const u=new URL(r.url());bad.push(u.host+u.pathname+' '+r.status())}});
  page.on('requestfailed',r=>{const u=new URL(r.url());bad.push(u.host+u.pathname+' FAILED '+r.failure()?.errorText)});
}
async function rec(n,action,suffix=''){
  await page.waitForTimeout(1500);
  await page.screenshot({path:`${EV}/step-${n}${suffix}.png`,fullPage:true});
  const t=await page.evaluate(()=>({time:new Date().toString(),text:document.body.innerText,sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,url:location.href,ls:Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k).slice(0,500)]))}));
  out(`## Step ${n}${suffix}\n- Action taken: ${action}\n- URL: ${t.url}\n- Device time: ${t.time}\n- Texts:\n${t.text.split('\n').filter(x=>x.trim()).slice(0,60).join(' | ')}\n- Measurements: scrollWidth=${t.sw}, clientWidth=${t.cw}\n- localStorage: ${JSON.stringify(t.ls)}\n- Console/errors: ${JSON.stringify(cons)}\n- Dialogs: ${JSON.stringify(dialogs)}\n- Non-2xx/failed requests: ${JSON.stringify(bad)}\n- Screenshot: ${EV}/step-${n}${suffix}.png\n`);
}
async function search(q){ const i=page.locator('input').first(); await i.fill(''); await i.fill(q); await page.waitForTimeout(3000); }
async function pick(region){ await page.locator('a',{hasText:region}).first().click(); await page.waitForTimeout(3000); }
await launch();
await page.goto('http://localhost:8090'); await rec(1,'Opened home page');
await search('Odessa'); await pick('Одеська область, Україна');
const btn=()=>page.locator('button[aria-label*="обран"]').first();
out('Fav button label before: '+await btn().getAttribute('aria-label'));
await btn().click(); await rec(2,'Searched Odessa, chose Одеська область Україна, clicked add to favorites');
out('Fav button label after: '+await btn().getAttribute('aria-label'));
await page.goto('http://localhost:8090'); await page.waitForTimeout(1000);
await search('Odessa'); await pick('Техас, США');
out('Fav button label before: '+await btn().getAttribute('aria-label'));
await btn().click(); await rec(3,'Searched Odessa, chose Техас США, clicked add to favorites');
out('Fav button label after: '+await btn().getAttribute('aria-label'));
await ctx.close();
await launch(); await page.goto('http://localhost:8090'); await rec(4,'Closed browser, relaunched with same profile, opened home page');
out('Links: '+JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('a')].map(a=>a.innerText.replace(/\n/g,' / ')+' -> '+a.getAttribute('href')))));
await page.locator('a',{hasText:'Техас'}).first().click(); await rec(5,'Clicked Odessa Texas in favorites list');
await page.goto('http://localhost:8090'); await page.waitForTimeout(1500);
await page.locator('a',{hasText:'Одеська область'}).first().click(); await rec(6,'Went to home page (via URL), clicked Одеса Ukraine in favorites list');
await ctx.close();
fs.writeFileSync(`${D}/output/TC-015.raw.txt`,log.join('\n'));
