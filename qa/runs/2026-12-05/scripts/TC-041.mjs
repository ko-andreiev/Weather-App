import { chromium } from '@playwright/test';
import fs from 'fs';
const D='runs/2026-12-05/evidence/TC-041';
const b = await chromium.launch();
const c = await b.newContext({viewport:{width:1280,height:800},locale:'uk-UA',timezoneId:'Europe/Kyiv'});
const p = await c.newPage();
const log=[];
p.on('console',m=>{if(['error','warning'].includes(m.type()))log.push('console.'+m.type()+': '+m.text())});
p.on('pageerror',e=>log.push('pageerror: '+e.message));
p.on('dialog',d=>{log.push('dialog: '+d.message());d.dismiss()});
p.on('response',r=>{const u=new URL(r.url());if(r.status()>=300||r.status()<200)log.push('net '+r.status()+' '+u.host+u.pathname)});
p.on('requestfailed',r=>{const u=new URL(r.url());log.push('failed '+u.host+u.pathname)});
p.on('request',r=>{const u=new URL(r.url());if(u.host!=='localhost:8090')log.push('ext '+r.method()+' '+u.host+u.pathname)});
const out=[];
async function snap(n,extra=''){
  await p.screenshot({path:`${D}/step-${n}.png`,fullPage:true});
  const o={t:await p.evaluate(()=>new Date().toString()),txt:await p.evaluate(()=>document.body.innerText),
   sw:await p.evaluate(()=>document.documentElement.scrollWidth+'/'+document.documentElement.clientWidth),
   opts:await p.evaluate(()=>[...document.querySelectorAll('[role=option],[role=listbox] *,li,button')].map(e=>e.tagName+':'+e.innerText.trim().replace(/\n/g,' / ')).filter(s=>s.length>3).slice(0,40))};
  out.push(`## Step ${n}\n${extra}- Device time: ${o.t}\n- scrollWidth/clientWidth: ${o.sw}\n- Texts:\n\`\`\`\n${o.txt}\n\`\`\`\n- Interactive/list items: ${JSON.stringify(o.opts)}\n- Console/network so far: ${JSON.stringify(log.splice(0))}\n- Screenshot: ${D}/step-${n}.png\n`);
}
await p.goto('http://localhost:8090'); await p.waitForTimeout(2000);
await snap(1,'- Action taken: opened http://localhost:8090\n');
let n=2;
for (const q of ['Kiev','Kharkov','Tokio']){
  const inp=p.locator('input').first();
  await inp.fill(''); await inp.fill(q);
  await p.waitForTimeout(3000);
  await snap(n,`- Action taken: cleared search field, typed «${q}», waited 3 s (no option selected)\n`);
  n++;
}
fs.writeFileSync('runs/2026-12-05/output/TC-041.md',`# TC-041 observations\nStatus: DONE\nBrowser/context: Chromium headless, 1280x800, locale uk-UA, tz Europe/Kyiv, network on, fresh context, favorites empty\nService URL patterns used: none (no routing)\n## Setup\nFresh browser context.\n`+out.join('\n'));
await b.close();
