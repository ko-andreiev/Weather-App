import { chromium } from '@playwright/test';
import fs from 'fs';
const D='runs/2026-12-06/evidence/TC-043/';
const b = await chromium.launch();
const c = await b.newContext({viewport:{width:1280,height:800},locale:'uk-UA',timezoneId:'Europe/Kyiv'});
const p = await c.newPage();
const logs=[];
p.on('console',m=>{if(['error','warning'].includes(m.type()))logs.push('console.'+m.type()+': '+m.text())});
p.on('pageerror',e=>logs.push('pageerror: '+e.message));
p.on('dialog',d=>{logs.push('dialog: '+d.message());d.dismiss()});
p.on('response',r=>{if(r.status()>=400)logs.push('HTTP '+r.status()+' '+r.url().replace(/\?.*/,''))});
p.on('requestfailed',r=>logs.push('FAILED '+r.url().replace(/\?.*/,'')));
let out='';
async function rec(n,action){
  await p.waitForTimeout(2500);
  await p.screenshot({path:D+`step-${n}.png`,fullPage:true});
  const o=await p.evaluate(()=>({t:new Date().toString(),txt:document.body.innerText,sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,url:location.href,
   els:[...document.querySelectorAll('button,a,input,[role=button]')].map(e=>e.tagName+'|'+(e.innerText||'').replace(/\n/g,' / ')+'|aria='+e.getAttribute('aria-label')+'|title='+e.title+'|href='+e.getAttribute('href'))}));
  out+=`\n## Step ${n}\n- Action taken: ${action}\n- Device time: ${o.t}\n- URL: ${o.url}\n- Texts:\n\`\`\`\n${o.txt}\n\`\`\`\n- Interactive elements:\n${o.els.map(e=>'  - '+e).join('\n')}\n- Measurements: scrollWidth ${o.sw}, clientWidth ${o.cw}\n- Console/network: ${logs.splice(0).join('; ')||'none'}\n- Screenshot: ${D}step-${n}.png\n`;
}
await p.goto('http://localhost:8090');
await rec(1,'Opened http://localhost:8090');
await p.getByRole('searchbox').fill('Київ');
await rec(2,'Typed «Київ» in the city search field');
await p.locator('a',{hasText:'Миколаївська область'}).filter({hasNotText:'Київське'}).first().click();
await rec(3,'Clicked option «Київ» / «Миколаївська область, Україна»');
// find Lviv
let sb=p.getByRole('searchbox');
if(!(await sb.count())){ await p.getByRole('link',{name:'Погода'}).click(); await p.waitForTimeout(1500); sb=p.getByRole('searchbox'); out+='\n(note: search field not on weather page; clicked «Погода» link to return home)\n';}
await sb.fill('Львів');
await p.waitForTimeout(2500);
await p.locator('a',{hasText:'Львів'}).first().click();
await p.waitForTimeout(1500);
const fav=p.getByRole('button',{name:/Додати в обрані/});
const fc=await fav.count();
if(fc) await fav.first().click();
await rec(4,`Typed «Львів», clicked first option, opened weather; favorite buttons «Додати в обрані» found: ${fc}; clicked: ${fc?'yes':'no'}`);
// favorites list
if(!(await p.getByRole('searchbox').count())){ await p.getByRole('link',{name:'Погода'}).click(); await p.waitForTimeout(1500); out+='\n(note: clicked «Погода» link to return home to see favorites list)\n';}
await rec(5,'Opened home page where favorites list «Обрані міста» is shown');
fs.writeFileSync('runs/2026-12-06/output/TC-043.md',`# TC-043 observations\nStatus: DONE\nBrowser/context: Chromium headless, fresh non-persistent context, 1280x800, locale uk-UA, timezone Europe/Kyiv, online\nService URL patterns used: none routed (geocoding-api.open-meteo.com and photon.komoot.io seen for search)\n`+out);
await b.close();
