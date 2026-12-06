import { chromium } from '@playwright/test';
import fs from 'fs';
const D='runs/2026-12-05', EV=`${D}/evidence/TC-013`, PROF=`${D}/profiles/TC-013`;
fs.rmSync(PROF,{recursive:true,force:true});
const out=[];
const log=s=>{out.push(s);console.log(s)};
const opts={headless:true,viewport:{width:1280,height:800},locale:'uk-UA',timezoneId:'Europe/Kyiv'};
let ctx,p,cons=[],bad=[];
async function launch(){
  ctx=await chromium.launchPersistentContext(PROF,opts);
  p=ctx.pages()[0]||await ctx.newPage();
  cons=[];bad=[];
  p.on('console',m=>{if(['error','warning'].includes(m.type()))cons.push(m.type()+': '+m.text().slice(0,200))});
  p.on('pageerror',e=>cons.push('pageerror: '+e.message));
  p.on('dialog',d=>{cons.push('dialog: '+d.message());d.dismiss()});
  p.on('response',r=>{if(r.status()>=300||r.status()<200)bad.push(r.url().replace(/\?.*/,'')+' '+r.status())});
  p.on('requestfailed',r=>bad.push(r.url().replace(/\?.*/,'')+' FAILED '+r.failure()?.errorText));
}
async function rec(n,action){
  await p.waitForTimeout(2500);
  await p.screenshot({path:`${EV}/step-${n}.png`,fullPage:true});
  const m=await p.evaluate(()=>({t:new Date().toString(),txt:document.body.innerText,sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,url:location.href}));
  const ls=await p.evaluate(()=>JSON.stringify(Object.fromEntries(Object.entries(localStorage))).slice(0,500));
  log(`## Step ${n}\n- Action taken: ${action}\n- URL: ${m.url}\n- Device time: ${m.t}\n- Texts:\n\`\`\`\n${m.txt.slice(0,1500)}\n\`\`\`\n- Measurements: scrollWidth=${m.sw}, clientWidth=${m.cw}\n- localStorage: ${ls}\n- Console/network: console=${JSON.stringify(cons)}; non-2xx/failed=${JSON.stringify(bad)}\n- Screenshot: ${EV}/step-${n}.png`);
  cons=[];bad=[];
}
async function search(q){
  const i=p.getByLabel('Назва міста');await i.fill('');await i.fill(q);await p.waitForTimeout(2500);
}
await launch();
await p.goto('http://localhost:8090');
await rec(1,'Opened home page');
await search('Львів');
await p.locator('a',{hasText:'Львів'}).first().click();
await p.waitForTimeout(2500);
await p.getByRole('button',{name:'Додати в обрані'}).click();
await rec(2,'Searched «Львів», opened result, clicked «Додати в обрані»');
await p.getByRole('link',{name:'До пошуку'}).click();
await p.waitForTimeout(1000);
await search('New York');
await p.locator('a',{hasText:'Нью-Йорк, США'}).first().click();
await p.waitForTimeout(2500);
await p.getByRole('button',{name:'Додати в обрані'}).click();
await rec(3,'Searched «New York», chose option «Нью-Йорк, США» (first in list), clicked «Додати в обрані»');
await p.reload();
await rec(4,'Reloaded page');
await ctx.close();
log('## Step 5\n- Action taken: closed the browser context completely');
await launch();
await p.goto('http://localhost:8090');
await rec(6,'Relaunched with same profile, opened home page');
const fav=p.locator('a',{hasText:'Нью-Йорк'}).first();
await fav.click();
await rec(7,'Clicked «Нью-Йорк» in favorites list');
await ctx.close();
fs.writeFileSync(`${D}/output/TC-013.md`,`# TC-013 observations\nStatus: DONE\nBrowser/context: Chromium headless, persistent context ${PROF}, 1280x800, locale uk-UA, tz Europe/Kyiv, network on\nService URL patterns used: none (no routing)\n\n`+out.join('\n\n')+'\n');
