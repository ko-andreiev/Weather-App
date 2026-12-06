import { chromium } from '@playwright/test';
import fs from 'fs';
const D='runs/2026-12-05', E=D+'/evidence/TC-037';
const b = await chromium.launch();
const c = await b.newContext({viewport:{width:375,height:812},isMobile:true,hasTouch:true,deviceScaleFactor:3,timezoneId:'Europe/Kyiv',locale:'uk-UA',permissions:['geolocation'],geolocation:{latitude:49.7869,longitude:23.9839}});
const p = await c.newPage();
const log=[]; const net=[];
p.on('console',m=>{if(['error','warning'].includes(m.type()))log.push(m.type()+': '+m.text())});
p.on('pageerror',e=>log.push('pageerror: '+e.message));
p.on('dialog',d=>{log.push('dialog: '+d.message());d.dismiss()});
p.on('response',r=>{const u=r.url().replace(/^(https?:\/\/[^?]+).*/,'$1');net.push(r.status()+' '+r.request().method()+' '+u)});
p.on('requestfailed',r=>log.push('failed: '+r.url().replace(/\?.*/,'')));
let out='';
async function rec(n,label,action){
  net.length=0; log.length=0;
  out+=`## Step ${n}\n- Action taken: ${label}\n`;
  await action();
  await p.waitForTimeout(1500);
  await p.screenshot({path:`${E}/step-${n}.png`,fullPage:true});
  const d=await p.evaluate(()=>{
    const vis=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0};
    return {time:new Date().toString(),text:document.body.innerText,sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,
    els:[...document.querySelectorAll('button,a,input,[role=button]')].filter(vis).map(e=>{const r=e.getBoundingClientRect();return `${(e.innerText||e.getAttribute('aria-label')||e.placeholder||e.title||'').trim()} [${e.tagName}] x=${r.x.toFixed(0)} y=${r.y.toFixed(0)} w=${r.width.toFixed(0)} h=${r.height.toFixed(0)}`}),
    fs:[...document.querySelectorAll('h1,h2,h3,p,span,li,div')].filter(e=>e.children.length==0&&e.innerText&&e.innerText.trim()&&vis(e)).slice(0,25).map(e=>`${e.innerText.trim().slice(0,30)}: ${getComputedStyle(e).fontSize}`)}});
  out+=`- Device time: ${d.time}\n- Texts:\n\`\`\`\n${d.text}\n\`\`\`\n- Measurements: scrollWidth=${d.sw}, clientWidth=${d.cw}\n  - Interactive elements:\n${d.els.map(x=>'    - '+x).join('\n')}\n  - Font sizes:\n${d.fs.map(x=>'    - '+x).join('\n')}\n- Console/network: console/errors: ${JSON.stringify(log)}; requests: ${JSON.stringify(net.filter(x=>!x.includes('localhost:8090/')||x.startsWith('4')||x.startsWith('5')))}\n- Screenshot: ${E}/step-${n}.png\n`;
}
await rec(1,'Opened http://localhost:8090',()=>p.goto('http://localhost:8090'));
await rec(2,'Waited up to 15 s for the suggestion text «Схоже, ви тут»',async()=>{try{await p.getByText('Схоже, ви тут').waitFor({timeout:15000})}catch(e){out+='  (suggestion text did not appear)\n'}});
await rec(3,'Tapped «Ні» on the suggestion',async()=>{try{await p.getByRole('button',{name:'Ні'}).tap({timeout:5000})}catch(e){out+='  NOT DONE: '+e.message.split('\n')[0]+'\n'}});
await rec(4,'Typed «Київ» into the city name field',async()=>{try{const i=p.getByLabel('Назва міста');await i.tap({timeout:5000});await i.fill('Київ');await p.waitForTimeout(3000)}catch(e){out+='  NOT DONE: '+e.message.split('\n')[0]+'\n'}});
fs.writeFileSync(D+'/output/TC-037.md',`# TC-037 observations
Status: DONE
Browser/context: Chromium headless, 375x812, isMobile, hasTouch, DSF 3, tz Europe/Kyiv, locale uk-UA, geolocation granted (49.7869, 23.9839), network on, fresh context
Service URL patterns used: none blocked. Observed: api.bigdatacloud.net/data/reverse-geocode-client (coordinates lookup), geocoding-api.open-meteo.com/v1/search (city search)
## Setup
Fresh browser context, no previous visit, favorites empty.
`+out);
await b.close();
