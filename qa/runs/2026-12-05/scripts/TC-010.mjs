import { chromium } from '@playwright/test';
const D='runs/2026-12-05/evidence/TC-010/';
const b = await chromium.launch();
const c = await b.newContext({viewport:{width:1280,height:800},timezoneId:'Europe/Kyiv',locale:'uk-UA'});
const p = await c.newPage();
let logs=[];
p.on('console',m=>{if(['error','warning'].includes(m.type()))logs.push('console '+m.type()+': '+m.text())});
p.on('pageerror',e=>logs.push('pageerror: '+e.message));
p.on('dialog',d=>{logs.push('dialog: '+d.message());d.dismiss()});
p.on('response',r=>{const u=new URL(r.url());if(r.status()>=300||r.status()<200)logs.push(`net ${r.status()} ${u.host}${u.pathname}`)});
p.on('requestfailed',r=>{const u=new URL(r.url());logs.push(`netfail ${u.host}${u.pathname}`)});
let reqs=[];
p.on('request',r=>{const u=new URL(r.url());if(!/\.(js|css)$/.test(u.pathname))reqs.push(r.method()+' '+u.host+u.pathname)});
async function rec(n,suffix=''){
  await p.screenshot({path:`${D}step-${n}${suffix}.png`,fullPage:true});
  const o=await p.evaluate(()=>({t:new Date().toString(),txt:document.body.innerText,sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth}));
  console.log(`--- step ${n}${suffix}\nDevice time: ${o.t}\nscrollWidth ${o.sw} clientWidth ${o.cw}\n${o.txt}\nlogs: ${JSON.stringify(logs)}\nreqs: ${JSON.stringify(reqs)}`);
  logs=[];reqs=[];
}
await p.goto('http://localhost:8090');
await p.waitForTimeout(1500);
await rec(1);
const cities=[['2','Tokyo',/Токіо/,/Japan|Японі/],['3','Нью-Йорк',/Нью-Йорк/,/Нью-Йорк|New York/],['4','Honolulu',/Гонолулу/,/Гаваї|Hawaii/]];
for(const [n,q,nameRe,regionRe] of cities){
  if(n!=='2'){await p.getByText('До пошуку').first().click();await p.waitForTimeout(1500);}
  await p.locator('input').first().fill(q);
  await p.waitForTimeout(3000);
  await rec(n+'a');
  const items=await p.evaluate(()=>[...document.querySelectorAll('a,button,[role=option],li')].map(e=>e.tagName+'|'+e.innerText.replace(/\n/g,' / ').slice(0,120)));
  console.log('ITEMS',JSON.stringify(items));
  const cand=p.getByRole('link').filter({hasText:nameRe}).filter({hasText:regionRe});
  console.log('candidates',await cand.count());
  if(await cand.count()) await cand.first().click();
  await p.waitForTimeout(4000);
  await rec(n);
}
await b.close();
