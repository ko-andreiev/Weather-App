import { chromium } from '@playwright/test';
import fs from 'fs';
const D='runs/2026-12-05', E=D+'/evidence/TC-042';
const b = await chromium.launch();
const c = await b.newContext({viewport:{width:1280,height:800},timezoneId:'Europe/Kyiv',locale:'uk-UA'});
const p = await c.newPage();
let net=[],cons=[];
p.on('response',r=>{ if(r.status()>=300||!r.url().startsWith('http://localhost:8090')) net.push(r.status()+' '+new URL(r.url()).host+new URL(r.url()).pathname); });
p.on('requestfailed',r=>net.push('FAILED '+r.url().split('?')[0]));
p.on('console',m=>{if(['error','warning'].includes(m.type()))cons.push(m.type()+': '+m.text())});
p.on('pageerror',e=>cons.push('pageerror: '+e.message));
p.on('dialog',d=>{cons.push('dialog: '+d.message());d.dismiss()});
let out=[];
async function rec(n,action,suffix=''){
  const t=await p.evaluate(()=>document.body.innerText);
  const m=await p.evaluate(()=>({d:new Date().toString(),sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,val:document.querySelector('input')?.value,opts:[...document.querySelectorAll('[role=option],mat-option,li')].map(e=>e.innerText.replace(/\n/g,' / '))}));
  await p.screenshot({path:`${E}/step-${n}${suffix}.png`,fullPage:true});
  out.push(`## Step ${n}\n- Action taken: ${action}\n- Device time: ${m.d}\n- Input value: ${JSON.stringify(m.val)}\n- List/option elements (in order): ${JSON.stringify(m.opts)}\n- Texts:\n\`\`\`\n${t}\n\`\`\`\n- Measurements: scrollWidth=${m.sw}, clientWidth=${m.cw}\n- Console/network: ${JSON.stringify(cons)} / ${JSON.stringify(net)}\n- Screenshot: ${E}/step-${n}${suffix}.png\n`);
  cons=[];net=[];
}
await p.goto('http://localhost:8090'); await p.waitForTimeout(1500);
await rec(1,'Opened http://localhost:8090');
let n=2;
for(const city of ['Tokyo','London','Paris','Kyiv']){
  const inp=p.locator('input').first();
  await inp.fill(''); await inp.click(); await inp.pressSequentially(city,{delay:50});
  await p.waitForTimeout(3000);
  await rec(n,`Typed «${city}» in the search field, waited 3 s (no Enter pressed)`);
  n++;
}
fs.writeFileSync(D+'/output/TC-042.md',`# TC-042 observations\nStatus: DONE\nBrowser/context: Chromium headless, 1280x800, tz Europe/Kyiv, locale uk-UA, network on\nService URL patterns used: none (no routing)\n## Setup\nFresh context, empty favorites.\n`+out.join('\n'));
await b.close();
