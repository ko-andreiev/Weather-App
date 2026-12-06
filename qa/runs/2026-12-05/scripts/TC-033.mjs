import { chromium } from '@playwright/test';
import fs from 'fs';
const D='runs/2026-12-05', ID='TC-033';
const ev=`${D}/evidence/${ID}`; fs.mkdirSync(ev,{recursive:true});
const prof=`${D}/profiles/${ID}`; fs.rmSync(prof,{recursive:true,force:true});
const opts={viewport:{width:1280,height:800},timezoneId:'Europe/Kyiv',locale:'uk-UA'};
const out=[];
const log=s=>{out.push(s);console.log(s)};
async function launch(){
  const ctx=await chromium.launchPersistentContext(prof,opts);
  const p=ctx.pages()[0]||await ctx.newPage();
  const cons=[],net=[],dlg=[];
  p.on('console',m=>{if(['error','warning'].includes(m.type()))cons.push(m.type()+': '+m.text())});
  p.on('pageerror',e=>cons.push('pageerror: '+e.message));
  p.on('dialog',async d=>{dlg.push(d.type()+': '+d.message());await d.dismiss()});
  p.on('response',r=>{const u=new URL(r.url());if(r.status()>=300||r.status()<200)net.push(u.host+u.pathname+' '+r.status())});
  p.on('requestfailed',r=>{const u=new URL(r.url());net.push(u.host+u.pathname+' FAILED '+r.failure()?.errorText)});
  const reqs=[];p.on('request',r=>{const u=new URL(r.url());reqs.push(u.host+u.pathname)});
  return {ctx,p,cons,net,dlg,reqs};
}
async function rec(h,n,label){
  const {p}=h;
  await p.screenshot({path:`${ev}/step-${n}.png`,fullPage:true});
  const d=await p.evaluate(()=>({t:new Date().toString(),txt:document.body.innerText,sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,url:location.href}));
  log(`## ${label}\n- URL: ${d.url}\n- Device time: ${d.t}\n- scrollWidth/clientWidth: ${d.sw}/${d.cw}\n- Console: ${JSON.stringify(h.cons)}\n- Non-2xx/failed: ${JSON.stringify(h.net)}\n- Dialogs: ${JSON.stringify(h.dlg)}\n- Requests so far: ${JSON.stringify([...new Set(h.reqs)])}\n- Texts:\n${d.txt}\n- Screenshot: ${ev}/step-${n}.png\n`);
}
// Setup
let h=await launch();
await h.p.goto('http://localhost:8090');
await h.p.fill('input','Львів');
await h.p.waitForTimeout(2500);
await h.p.click('a:has-text("Львів")');
await h.p.waitForTimeout(3000);
await h.p.click('button[aria-label="Додати в обрані"]');
await h.p.waitForTimeout(1000);
await rec(h,0,'Setup (after adding Львів to favorites)');
await h.ctx.close();
// Step 1
h=await launch();
await h.p.goto('http://localhost:8090');
await h.p.waitForTimeout(1000);
await rec(h,1,'Step 1 (home page opened, ~1 s)');
// Step 2
await h.p.waitForTimeout(10000);
await rec(h,2,'Step 2 (after 10 s wait)');
// Step 3
const fav=h.p.locator('a:has-text("Львів")').first();
log('Favorite link candidates: '+await h.p.locator('a:has-text("Львів")').count());
await fav.click();
await h.p.waitForTimeout(3000);
await rec(h,3,'Step 3 (opened Львів from favorites)');
// Step 4
await h.p.click('a:has-text("До пошуку")');
await h.p.waitForTimeout(1000);
await h.p.fill('input','Харків');
await h.p.waitForTimeout(2500);
await rec(h,'4a','Step 4a (search Харків)');
const res=h.p.locator('a:has-text("Харків")').first();
await res.click();
await h.p.waitForTimeout(3000);
await rec(h,4,'Step 4 (Харків weather)');
await h.ctx.close();
fs.writeFileSync(`${D}/output/_${ID}_raw.txt`,out.join('\n'));
