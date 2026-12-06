import { chromium } from '@playwright/test';
import fs from 'fs';
const D='runs/2026-12-05', EV=D+'/evidence/TC-007';
const browser = await chromium.launch({headless:true});
const ctx = await browser.newContext({viewport:{width:1280,height:800},locale:'uk-UA',timezoneId:'Europe/Kyiv'});
const page = await ctx.newPage();
const log=[];
page.on('console',m=>{if(['error','warning'].includes(m.type()))log.push('console '+m.type()+': '+m.text())});
page.on('pageerror',e=>log.push('pageerror: '+e.message));
page.on('dialog',d=>{log.push('dialog: '+d.message());d.dismiss()});
const reqs=[];
page.on('response',r=>{const u=new URL(r.url());if(!u.pathname.endsWith('.js'))reqs.push(r.status()+' '+u.host+u.pathname+u.search)});
page.on('requestfailed',r=>log.push('failed: '+r.url()));
async function rec(n,extra=''){
  await page.waitForTimeout(1500);
  await page.screenshot({path:`${EV}/step-${n}.png`,fullPage:true});
  const info=await page.evaluate(()=>({t:new Date().toString(),txt:document.body.innerText,sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth}));
  console.log(`\n=== STEP ${n} ===\nTIME ${info.t}\nSCROLL ${info.sw}/${info.cw}\nTEXT:\n${info.txt}\nLOG:\n${log.join('\n')}\nREQS:\n${reqs.join('\n')}`);
  log.length=0; reqs.length=0;
}
await page.goto('http://localhost:8090',{waitUntil:'networkidle'});
await rec(1);
const input=page.getByRole('searchbox').or(page.getByRole('textbox')).first();
await input.fill('Київ');
await input.press('Enter').catch(()=>{});
await rec(2);
const links=await page.locator('a').all();
let target=null;
for(const a of links){const t=(await a.innerText()).trim().split('\n').map(x=>x.trim());if(t[0]==='Київ'&&t.includes('Миколаївська область, Україна')){target=a;break;}}
console.log('target found: '+!!target);
await target.click();
await page.waitForLoadState('networkidle').catch(()=>{});
console.log('URL after click: '+page.url());
await rec(3);
await browser.close();
