import { chromium } from '@playwright/test';
import fs from 'fs';
const D='runs/2026-12-05', E=D+'/evidence/TC-006';
const b = await chromium.launch();
const c = await b.newContext({viewport:{width:1280,height:800},timezoneId:'Europe/Kyiv',locale:'uk-UA'});
const p = await c.newPage();
let log=[]; const out=[];
p.on('console',m=>{if(['error','warning'].includes(m.type()))log.push('console.'+m.type()+': '+m.text())});
p.on('pageerror',e=>log.push('pageerror: '+e.message));
p.on('dialog',d=>{log.push('dialog: '+d.message());d.dismiss()});
p.on('request',r=>{const u=new URL(r.url()); if(!u.pathname.match(/\.(js|css|woff2)$/)) log.push('REQ '+u.host+u.pathname+u.search)});
p.on('response',r=>{const u=new URL(r.url()); if(r.status()>=300) log.push('NON2xx '+u.host+u.pathname+' '+r.status())});
p.on('requestfailed',r=>{const u=new URL(r.url()); log.push('FAILED '+u.host+u.pathname)});
async function rec(n,action){
  log=[]; out.push(`## Step ${n}\n- Action taken: ${action}`);
  await p.waitForTimeout(2500);
  await p.screenshot({path:`${E}/step-${n}.png`,fullPage:true});
  const dt=await p.evaluate(()=>new Date().toString());
  const txt=await p.evaluate(()=>document.body.innerText);
  const w=await p.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.clientWidth]);
  out.push(`- Device time: ${dt}\n- Texts:\n\`\`\`\n${txt}\n\`\`\`\n- Measurements: scrollWidth=${w[0]} clientWidth=${w[1]}\n- Console/network:\n${log.join('\n')}\n- Screenshot: ${E}/step-${n}.png`);
}
async function find(name){
  const inp=p.locator('input').first(); await inp.fill(''); await inp.click(); await inp.pressSequentially(name,{delay:60});
}
await p.goto('http://localhost:8090'); await rec(1,'Opened http://localhost:8090');
await find('Odessa'); await rec(2,'Typed «Odessa» into the city search field');
await p.getByRole('link',{name:/Одеськ.*Україна/}).click(); await rec(3,'Clicked option «Одеса, Одеська область, Україна»');
out.push('URL after step 3: '+p.url());
await p.getByRole('link',{name:/До пошуку/}).click(); await p.waitForTimeout(800);
out.push('Between steps 3 and 4: clicked «До пошуку»; URL: '+p.url());
await find('Paris'); await rec(4,'Typed «Paris» into the city search field');
await p.getByRole('link',{name:/Paris|Париж/}).filter({hasText:/Техас/}).click(); await rec(5,'Clicked option «Paris, Техас, США»');
out.push('URL after step 5: '+p.url());
fs.writeFileSync(D+'/output/TC-006.md','# TC-006 observations\nStatus: DONE\nBrowser/context: Chromium headless, 1280x800, timezoneId Europe/Kyiv, locale uk-UA, online, fresh profile (favorites empty)\nService URL patterns used: none blocked; observed: geocoding-api.open-meteo.com (search/city by id), photon.komoot.io (search), api.open-meteo.com/v1/forecast (weather)\n## Setup\nFresh context, no storage.\n'+out.join('\n'));
await b.close();
