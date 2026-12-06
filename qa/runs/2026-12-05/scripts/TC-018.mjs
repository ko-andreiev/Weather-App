import { chromium } from '@playwright/test';
import fs from 'fs';
const D='runs/2026-12-05', EV=D+'/evidence/TC-018';
fs.mkdirSync(EV,{recursive:true});
const b = await chromium.launch();
const c = await b.newContext({viewport:{width:1280,height:800},locale:'uk-UA',timezoneId:'Europe/Kyiv'});
const p = await c.newPage();
let log=[];
p.on('console',m=>{if(['error','warning'].includes(m.type()))log.push('console.'+m.type()+': '+m.text())});
p.on('pageerror',e=>log.push('pageerror: '+e.message));
p.on('dialog',async d=>{log.push('DIALOG '+d.type()+': '+d.message());await d.dismiss()});
p.on('response',r=>{const u=new URL(r.url());if(r.status()>=400)log.push('HTTP '+r.status()+' '+u.host+u.pathname)});
p.on('requestfailed',r=>{const u=new URL(r.url());log.push('FAILED '+u.host+u.pathname+' '+r.failure()?.errorText)});
p.on('request',r=>{const u=new URL(r.url());if(u.host!=='localhost:8090')log.push('req '+u.host+u.pathname+' '+u.search.slice(0,90))});
let out=[];
async function rec(n,label,extra=''){
  await p.waitForTimeout(1500);
  await p.screenshot({path:`${EV}/step-${n}.png`,fullPage:true});
  const dt=await p.evaluate(()=>new Date().toString());
  const txt=await p.evaluate(()=>document.body.innerText);
  const w=await p.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.clientWidth]);
  const dom=await p.evaluate(()=>({imgSrcX:document.querySelectorAll('img[src="x"]').length,imgs:document.querySelectorAll('img').length,inputValue:document.querySelector('input')?.value,hasInput:!!document.querySelector('input'),alertDefined:typeof window.alert}));
  out.push(`## Step ${n}\n- Action taken: ${label}\n- Device time: ${dt}\n- Measurements: scrollWidth=${w[0]}, clientWidth=${w[1]}\n- DOM facts: ${JSON.stringify(dom)}\n- Console/network/dialogs:\n${log.map(l=>'  - '+l).join('\n')||'  - (none)'}\n- Texts:\n\`\`\`\n${txt}\n\`\`\`\n${extra}- Screenshot: ${EV}/step-${n}.png\n`);
  log=[];
}
async function search(q){
  if(!(await p.locator('input').count())){const t=p.getByText('До пошуку').first(); if(await t.count()){await t.click();await p.waitForTimeout(800);}}
  const i=p.locator('input').first(); await i.fill(''); await i.fill(q); await p.keyboard.press('Enter'); await p.waitForTimeout(3500);
}
await p.goto('http://localhost:8090'); await p.waitForTimeout(1500);
await rec(1,'opened home page');
const qs=['<img src=x onerror=alert(1)>',"'; DROP TABLE cities; --",'%00%27"\\','🌧️🌧️'];
for(let k=0;k<qs.length;k++){
  await search(qs[k]);
  const opts=await p.evaluate(()=>[...document.querySelectorAll('button,li,[role=option],a')].map(e=>e.innerText.replace(/\n/g,' / ')).filter(t=>t));
  await rec(k+2,`typed exactly ${JSON.stringify(qs[k])} into search and pressed Enter`,'- Clickable elements: '+JSON.stringify(opts)+'\n');
}
fs.writeFileSync(D+'/output/TC-018.md',`# TC-018 observations\nStatus: DONE\nBrowser/context: Chromium headless, 1280x800, locale uk-UA, timezone Europe/Kyiv, network on, fresh profile (favorites empty)\nService URL patterns used: none blocked/altered\n## Setup\nFresh browser context. Dialogs (alert) are logged and dismissed.\n`+out.join('\n'));
await b.close();
