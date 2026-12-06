import { chromium } from '@playwright/test';
import fs from 'fs';
const D='runs/2026-12-05', E=D+'/evidence/TC-004';
const b = await chromium.launch();
const c = await b.newContext({viewport:{width:1280,height:800},timezoneId:'Europe/Kyiv',locale:'uk-UA'});
const p = await c.newPage();
let out=[], cur=[];
p.on('console',m=>{if(['error','warning'].includes(m.type()))cur.push('console.'+m.type()+': '+m.text())});
p.on('pageerror',e=>cur.push('pageerror: '+e.message));
p.on('dialog',d=>{cur.push('dialog: '+d.message());d.dismiss()});
p.on('requestfailed',r=>cur.push('requestfailed: '+r.url().replace(/\?.*/,'')+' '+(r.failure()?.errorText)));
const reqs=[];
p.on('response',r=>{const u=new URL(r.url());reqs.push(r.status()+' '+u.host+u.pathname+(u.search?'?'+u.search.slice(1,80):''))});
async function rec(n,action){
  const text=await p.evaluate(()=>document.body.innerText);
  const dt=await p.evaluate(()=>new Date().toString());
  const w=await p.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.clientWidth]);
  await p.screenshot({path:`${E}/step-${n}.png`,fullPage:true});
  out.push(`## Step ${n}\n- Action taken: ${action}\n- Device time: ${dt}\n- Input value: ${JSON.stringify(await p.locator('input').first().inputValue().catch(()=>null))}\n- Texts:\n\`\`\`\n${text}\n\`\`\`\n- Measurements: scrollWidth=${w[0]}, clientWidth=${w[1]}\n- Console/network: ${cur.join('; ')||'no errors/warnings'}; responses since last step: ${reqs.filter(x=>!/\.(js|css|woff2)/.test(x)).join(' | ')||'none'}\n- Screenshot: ${E}/step-${n}.png\n`);
  cur=[];reqs.length=0;
}
async function search(q){
  const i=p.locator('input').first();
  await i.fill(q);
  await p.waitForTimeout(3500);
}
await p.goto('http://localhost:8090'); await p.waitForTimeout(1500);
await rec(1,'opened http://localhost:8090');
const qs=['   кИЇв   ','  KYIV  ','Біла Церква','Нью-Йорк','New York'];
for(let k=0;k<qs.length;k++){
  await search(qs[k]);
  let act=`typed ${JSON.stringify(qs[k])} into the city name field, waited 3.5 s (no Enter pressed)`;
  await rec(k+2,act);
}
fs.writeFileSync(D+'/output/TC-004.md',`# TC-004 observations\nStatus: DONE\nBrowser/context: Chromium headless, 1280x800, tz Europe/Kyiv, locale uk-UA, network on, fresh context (favorites empty)\nService URL patterns used: none (no routing)\n## Setup\nFresh context, no profile.\n`+out.join('\n'));
await b.close();
