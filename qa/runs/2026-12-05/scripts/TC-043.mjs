import { chromium } from '@playwright/test';
import fs from 'fs';
const D='runs/2026-12-05/evidence/TC-043/';
const b = await chromium.launch();
const c = await b.newContext({viewport:{width:1280,height:800},locale:'uk-UA',timezoneId:'Europe/Kyiv'});
const p = await c.newPage();
const logs=[];
p.on('console',m=>{if(['error','warning'].includes(m.type()))logs.push('console.'+m.type()+': '+m.text())});
p.on('pageerror',e=>logs.push('pageerror: '+e.message));
p.on('dialog',d=>{logs.push('dialog: '+d.message());d.dismiss()});
p.on('response',r=>{const u=new URL(r.url());if(r.status()>=400)logs.push('HTTP '+r.status()+' '+u.host+u.pathname)});
p.on('requestfailed',r=>{const u=new URL(r.url());logs.push('FAILED '+u.host+u.pathname)});
const reqs=[];p.on('request',r=>{const u=new URL(r.url());if(u.host!=='localhost:8090')reqs.push(u.host+u.pathname)});
async function rec(n,label){
  await p.waitForTimeout(1500);
  await p.screenshot({path:D+`step-${n}${label||''}.png`,fullPage:true});
  const o=await p.evaluate(()=>({t:new Date().toString(),txt:document.body.innerText,sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,title:document.title,url:location.href}));
  console.log(`\n=== STEP ${n}${label||''} ===\nDevice time: ${o.t}\nURL: ${o.url}\nscrollWidth/clientWidth: ${o.sw}/${o.cw}\n${o.txt}\nLOGS: ${JSON.stringify(logs)}\nEXT REQS: ${JSON.stringify(reqs)}`);
  logs.length=0;reqs.length=0;
}
await p.goto('http://localhost:8090'); await rec(1);
await p.locator('input').fill('Київ'); await p.waitForTimeout(2500); await rec(2);
// option for Київ in Миколаївська область
const opt=p.locator('a.mat-mdc-list-item',{hasText:'Миколаївська область, Україна'}).filter({hasText:/^\s*Київ\s*Миколаївська область/});
console.log('matching options',await opt.count());
await opt.first().click(); await p.waitForTimeout(3000); await rec(3);
console.log(await p.evaluate(()=>[...document.querySelectorAll('button,a,input,[role=button]')].map(e=>e.tagName+'|'+(e.innerText||e.getAttribute('aria-label')||e.title)+'|'+e.getAttribute('aria-label')+'|'+e.getAttribute('title'))));
await p.getByText('До пошуку').click(); await p.waitForTimeout(1500);
await p.locator('input').fill('Львів'); await p.waitForTimeout(2500); await rec(4,'a-search');
const l=p.locator('a.mat-mdc-list-item').filter({hasText:/^\s*Львів(?!ськ)/}).first();
console.log('lviv opt',await p.locator('a.mat-mdc-list-item').filter({hasText:/^\s*Львів(?!ськ)/}).count());
await l.click(); await p.waitForTimeout(3000); await rec(4,'b-weather');
await p.getByRole('button',{name:'Додати в обрані'}).click(); await p.waitForTimeout(1000); await rec(4,'c-added');
console.log(await p.evaluate(()=>[...document.querySelectorAll('button,a,input,[role=button]')].map(e=>e.tagName+'|'+(e.innerText||'')+'|'+e.getAttribute('aria-label')+'|'+e.getAttribute('title'))));
await p.getByText('До пошуку').click(); await p.waitForTimeout(1500); await rec(5);
console.log(await p.evaluate(()=>[...document.querySelectorAll('button,a,input,[role=button]')].map(e=>e.tagName+'|'+(e.innerText||'')+'|'+e.getAttribute('aria-label')+'|'+e.getAttribute('title')+'|'+e.getAttribute('href'))));
console.log('LS',await p.evaluate(()=>JSON.stringify(Object.entries(localStorage)).slice(0,500)));
await b.close();
