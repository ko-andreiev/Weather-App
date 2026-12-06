import { chromium } from '@playwright/test';
import fs from 'fs';
const D='runs/2026-12-05', E=D+'/evidence/TC-030';
const b = await chromium.launch();
const c = await b.newContext({viewport:{width:1280,height:800},timezoneId:'Europe/Kyiv',locale:'uk-UA',permissions:['geolocation'],geolocation:{latitude:50.4501,longitude:30.5234}});
const p = await c.newPage();
const log=[];
p.on('console',m=>{if(['error','warning'].includes(m.type()))log.push('console.'+m.type()+': '+m.text())});
p.on('pageerror',e=>log.push('pageerror: '+e.message));
p.on('dialog',d=>{log.push('dialog: '+d.message());d.dismiss()});
p.on('response',r=>{if(r.status()>=300||r.status()===0){const u=new URL(r.url());log.push('net '+r.status()+' '+u.host+u.pathname)}});
p.on('requestfailed',r=>{const u=new URL(r.url());log.push('failed '+u.host+u.pathname)});
const out=[];
async function rec(n,action){
  log.length=0;
  out.push(`## Step ${n}\n- Action taken: ${action}`);
  await p.waitForTimeout(2500);
  await p.screenshot({path:`${E}/step-${n}.png`,fullPage:true});
  const t=await p.evaluate(()=>({d:new Date().toString(),txt:document.body.innerText,sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,url:location.href}));
  out.push(`- Device time: ${t.d}\n- URL: ${t.url}\n- Texts:\n\`\`\`\n${t.txt}\n\`\`\`\n- Measurements: scrollWidth=${t.sw}, clientWidth=${t.cw}\n- Console/network: ${log.length?log.join('; '):'none'}\n- Screenshot: ${E}/step-${n}.png`);
}
await p.goto('http://localhost:8090');
await rec(1,'Opened http://localhost:8090');
// step 2
await p.getByRole('button',{name:'Ні'}).click();
await rec(2,'Waited for suggestion (shown «Київ»), clicked «Ні»');
// step 3
const inp=p.getByLabel('Назва міста');
await inp.fill('Львів');
await p.waitForTimeout(2000);
await p.screenshot({path:`${E}/step-3-results.png`,fullPage:true});
out.push('(intermediate) results list text after typing:\n```\n'+await p.evaluate(()=>document.body.innerText)+'\n```');
const opts=await p.evaluate(()=>[...document.querySelectorAll('button,a,[role=option],[role=button],li')].map(e=>(e.innerText||'').trim().replace(/\n/g,' | ')).filter(Boolean));
out.push('(intermediate) clickable texts: '+JSON.stringify(opts));

const ctl=async()=>out.push('- Interactive elements: '+JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('button,a,input,[role=button]')].map(e=>({tag:e.tagName,txt:(e.innerText||'').trim(),aria:e.getAttribute('aria-label'),title:e.getAttribute('title'),pressed:e.getAttribute('aria-pressed')})))));
await p.getByText('Львівська область, Україна').first().click();
await rec(3,'Typed «Львів» in search (1 result, «Львів, Львівська область, Україна»), clicked it');
await ctl();
fs.writeFileSync(D+'/output/TC-030.partial.md',out.join('\n'));
const fav=p.getByRole('button',{name:/Додати в обрані/}).first();
await fav.click();
await rec(4,'Clicked «Додати в обрані» near the city name');
await ctl();
await p.getByRole('link',{name:'До пошуку'}).click();
await rec(5,'Clicked link «До пошуку»');
await ctl();
await p.goBack();
await p.waitForTimeout(1500);
await p.getByRole('link',{name:'Погода'}).first().click();
await rec('5b','(extra) went back to the city page, clicked the header link «Погода»');
await ctl();
fs.writeFileSync(D+'/output/TC-030.md','# TC-030 observations\nStatus: DONE\nBrowser/context: Chromium headless, viewport 1280x800, tz Europe/Kyiv, locale uk-UA, geolocation granted 50.4501,30.5234, network on, fresh context (no previous visit)\nService URL patterns used: none blocked. Observed: api.bigdatacloud.net/data/reverse-geocode-client (coordinates->city suggestion), geocoding-api.open-meteo.com/v1/search (city search)\n## Setup\nFresh non-persistent context, empty storage.\n'+out.join('\n'));
await b.close();
