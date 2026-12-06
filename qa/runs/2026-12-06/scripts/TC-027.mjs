import { chromium } from '@playwright/test';
import fs from 'fs';
const D='runs/2026-12-06', PROF=D+'/profiles/TC-027', EV=D+'/evidence/TC-027', URL='http://localhost:8090';
fs.rmSync(PROF,{recursive:true,force:true}); fs.mkdirSync(EV,{recursive:true});
const opts={viewport:{width:1280,height:800},locale:'uk-UA',timezoneId:'Europe/Kyiv',headless:true};
const log=[];
function hook(p,tag){
  p.on('console',m=>{if(['error','warning'].includes(m.type())) log.push(`[${tag}] console.${m.type()}: ${m.text()}`)});
  p.on('pageerror',e=>log.push(`[${tag}] pageerror: ${e.message}`));
  p.on('dialog',d=>{log.push(`[${tag}] dialog: ${d.message()}`);d.dismiss()});
  p.on('requestfailed',r=>{const u=new URL(r.url());log.push(`[${tag}] failed: ${u.host+u.pathname} ${r.failure()?.errorText}`)});
  p.on('response',r=>{if(r.status()>=300){const u=new URL(r.url());log.push(`[${tag}] ${r.status()}: ${u.host+u.pathname}`)}});
}
async function snap(p,name,tag){
  await p.screenshot({path:`${EV}/${name}.png`,fullPage:true});
  const o=await p.evaluate(()=>({t:new Date().toString(),txt:document.body.innerText,sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth}));
  console.log(`=== ${tag} ${name}\nTIME ${o.t}\nSW ${o.sw} CW ${o.cw}\n${o.txt}\nLOG\n${log.splice(0).join('\n')}`);
}
// Setup
let c=await chromium.launchPersistentContext(PROF,opts);
let p=c.pages()[0]||await c.newPage(); hook(p,'setup');
await p.goto(URL);
await p.locator('input').fill('Львів');
await p.waitForTimeout(2500);
await snap(p,'setup-1-search','setup');
await p.getByRole('link',{name:/Львів/}).first().click();
await p.waitForTimeout(4000);
await snap(p,'setup-2-weather','setup');
console.log('BTNS',JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('button')].map(e=>(e.innerText||'')+'|'+e.getAttribute('aria-label')))));
await p.getByRole('button',{name:/Додати в обрані/}).first().click();
await p.waitForTimeout(1000);
await snap(p,'setup-3-fav','setup');
const st=await p.evaluate(()=>({ls:{...localStorage},sw:navigator.serviceWorker?.controller?'ctrl':'none'}));
console.log('STORAGE',JSON.stringify(st).slice(0,300));
await p.waitForTimeout(3000);
await c.close();
// Step 1/2
c=await chromium.launchPersistentContext(PROF,{...opts,offline:true});
p=c.pages()[0]||await c.newPage(); hook(p,'run');
let nav='ok';
try{await p.goto(URL,{timeout:30000})}catch(e){nav=e.message.split('\n')[0]}
console.log('NAV',nav);
await p.waitForTimeout(4000);
await snap(p,'step-1','step1');
console.log('LINKS',JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('a,button')].map(e=>e.tagName+'|'+(e.innerText||e.getAttribute('aria-label')))))); 
await p.getByRole('link',{name:/Львів/}).first().click();
await p.waitForTimeout(4000);
await snap(p,'step-2','step2');
console.log('URL',p.url());
await c.close();
