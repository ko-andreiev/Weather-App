import { chromium } from '@playwright/test';
import fs from 'fs';
const D='runs/2026-12-05', E=D+'/evidence/TC-025';
const b = await chromium.launch();
const c = await b.newContext({viewport:{width:1280,height:800},timezoneId:'Europe/Kyiv',locale:'uk-UA'});
const p = await c.newPage();
let log=[]; let out='';
p.on('console',m=>{if(['error','warning'].includes(m.type()))log.push('console.'+m.type()+': '+m.text())});
p.on('pageerror',e=>log.push('pageerror: '+e.message));
p.on('dialog',async d=>{log.push('dialog: '+d.message());await d.dismiss()});
p.on('response',r=>{if(r.status()>=300||r.status()<200){const u=new URL(r.url());log.push('HTTP '+r.status()+' '+u.host+u.pathname)}});
p.on('requestfailed',r=>{const u=new URL(r.url());log.push('FAILED '+u.host+u.pathname+' '+r.failure()?.errorText)});
p.on('request',r=>{const u=new URL(r.url());if(u.host!=='localhost:8090')log.push('req '+u.host+u.pathname)});
async function rec(n,action,suffix=''){
  await p.screenshot({path:`${E}/step-${n}${suffix}.png`,fullPage:true});
  const t=await p.evaluate(()=>({dt:new Date().toString(),txt:document.body.innerText,sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth}));
  out+=`## Step ${n}${suffix}\n- Action taken: ${action}\n- Device time: ${t.dt}\n- Texts:\n\`\`\`\n${t.txt}\n\`\`\`\n- Measurements: scrollWidth ${t.sw}, clientWidth ${t.cw}\n- Console/network:\n${log.map(l=>'  - '+l).join('\n')||'  - none'}\n- Screenshot: ${E}/step-${n}${suffix}.png\n\n`;
  log=[];
}
// 1
await p.goto('http://localhost:8090'); await p.waitForTimeout(1500);
await rec(1,'Opened home page');
// 2
await p.fill('input','Tokyo'); await p.waitForTimeout(2000);
await p.getByText('Токіо, Японія').first().click();
await p.waitForTimeout(4000);
await rec(2,'Typed Tokyo, chose Токіо, Японія');
// 3
const btn=p.getByRole('button',{name:/Додати в обрані/});
out+=`(buttons: ${JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('button')].map(e=>(e.innerText||e.getAttribute('aria-label')||'')+'|'+(e.getAttribute('aria-label')||''))))})\n`;
await btn.first().click(); await p.waitForTimeout(1000);
await rec(3,'Clicked add to favorites');
// 4
await c.setOffline(true); await p.waitForTimeout(1000);
await rec(4,'setOffline(true)');
// 5
await p.getByText('До пошуку').first().click(); await p.waitForTimeout(1000);
await rec(5,'Clicked До пошуку (back to home) while offline','a');
out+=`(links/buttons: ${JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('button,a')].map(e=>e.tagName+'|'+(e.innerText||'')+'|'+(e.getAttribute('aria-label')||''))))})\n`;
await p.locator('button,a').filter({hasText:'Токіо'}).first().click(); await p.waitForTimeout(5000);
await rec(5,'Clicked Токіо in favorites while offline');
// 6
await c.setOffline(false); await p.waitForTimeout(1500);
await rec(6,'setOffline(false)');
// 7
const retry=p.getByRole('button',{name:/Повтор|Спробувати|Оновити/i});
out+=`(buttons: ${JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('button,a')].map(e=>e.tagName+'|'+(e.innerText||'')+'|'+(e.getAttribute('aria-label')||''))))})\n`;
out+=`(retry matches: ${await retry.count()})\n`;
if(await retry.count()){await retry.first().click(); await p.waitForTimeout(4000);}
await rec(7,'Clicked retry (if present)');
fs.writeFileSync(D+'/output/TC-025.md',`# TC-025 observations\nStatus: DONE\nBrowser/context: Chromium headless, 1280x800, Europe/Kyiv, uk-UA\nService URL patterns used: none (setOffline only)\n## Setup\nFresh context, no previous visit.\n\n`+out);
await b.close();
