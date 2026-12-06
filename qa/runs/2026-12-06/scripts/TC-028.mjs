import { chromium } from '@playwright/test';
import fs from 'fs';
const D='runs/2026-12-06/evidence/TC-028/';
const b = await chromium.launch();
const c = await b.newContext({viewport:{width:1280,height:800},locale:'uk-UA',timezoneId:'Europe/Kyiv'});
const p = await c.newPage();
const logs=[];
p.on('console',m=>{if(['error','warning'].includes(m.type()))logs.push('console.'+m.type()+': '+m.text())});
p.on('pageerror',e=>logs.push('pageerror: '+e.message));
p.on('dialog',d=>{logs.push('dialog: '+d.message());d.dismiss()});
p.on('requestfailed',r=>{const u=new URL(r.url());logs.push('FAILED '+u.host+u.pathname+' '+r.failure()?.errorText)});
p.on('response',r=>{if(r.status()>=300||r.status()<200){const u=new URL(r.url());logs.push(r.status()+' '+u.host+u.pathname)}});
const reqs=[];
p.on('request',r=>{const u=new URL(r.url());if(u.host!=='localhost:8090')reqs.push(u.host+u.pathname)});
async function rec(n,extra=''){
  await p.screenshot({path:D+`step-${n}.png`,fullPage:true});
  const o=await p.evaluate(()=>({t:new Date().toString(),txt:document.body.innerText,sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,
    el:[...document.querySelectorAll('button,a,input,[role=button]')].map(e=>e.tagName+'|'+(e.innerText||e.getAttribute('aria-label')||e.placeholder||e.title)+'|'+(e.getAttribute('aria-label')||'')+'|'+(e.getAttribute('aria-pressed')||''))}));
  console.log(`=== STEP ${n} ${extra}\nTIME ${o.t}\nSCROLL ${o.sw}/${o.cw}\nELEMENTS ${JSON.stringify(o.el)}\nTEXT\n${o.txt}\nLOGS ${JSON.stringify(logs.splice(0))}\nEXTERNAL REQS ${JSON.stringify(reqs.splice(0))}`);
}
await p.goto('http://localhost:8090'); await p.waitForTimeout(1500); await rec(1);
const inp=p.locator('input').first();
await inp.fill('Київ'); await p.waitForTimeout(2500); await rec('2a-search');
await p.locator('a',{hasText:'Місто Київ, Україна'}).first().click();
await p.waitForTimeout(4000); await rec('2b-weather');
console.log('URL',p.url());
const star=p.getByRole('button',{name:/Додати в обрані/});
console.log('star count',await star.count());
await star.first().click(); await p.waitForTimeout(1000); await rec(2);
await c.setOffline(true); await p.waitForTimeout(500); await rec(3);
await p.locator('a',{hasText:'Погода'}).first().click().catch(()=>{}); await p.waitForTimeout(1000);
await rec('3b-home');
const inp2=p.locator('input').first();
await inp2.fill('Tokyo'); await p.waitForTimeout(5000); await rec('4');
await p.waitForTimeout(5000); await rec('4-10s');
await b.close();
