import { webkit } from '@playwright/test';
import fs from 'fs';
const D='runs/2026-12-06', EV=`${D}/evidence/TC-039`;
fs.mkdirSync(EV,{recursive:true});
const b = await webkit.launch();
const c = await b.newContext({viewport:{width:375,height:812},isMobile:true,hasTouch:true,deviceScaleFactor:3,timezoneId:'Europe/Kyiv',locale:'uk-UA',serviceWorkers:'allow'});
const allowed = h => h==='localhost' || h==='geocoding-api.open-meteo.com' || h==='api.open-meteo.com' || h==='photon.komoot.io';
const blocked=[];
await c.route('**/*', (r,q)=>{const u=new URL(q.url());if(allowed(u.hostname))return r.fallback();blocked.push(u.host+u.pathname);return r.abort('connectionrefused');});
const p = await c.newPage();
const log=[];const net=[];
p.on('console',m=>{if(['error','warning'].includes(m.type()))log.push(`console.${m.type()}: ${m.text().slice(0,200)}`)});
p.on('pageerror',e=>log.push('pageerror: '+e.message));
p.on('dialog',d=>{log.push('dialog: '+d.message());d.dismiss()});
p.on('response',r=>{const u=new URL(r.url());if(!r.ok())net.push(`${r.status()} ${u.host}${u.pathname}`)});
p.on('requestfailed',r=>{const u=new URL(r.url());net.push(`FAILED ${u.host}${u.pathname} ${r.failure()?.errorText}`)});
const out=[];
async function rec(n,action,suffix=''){
  const f=`${EV}/step-${n}${suffix}.png`;
  await p.screenshot({path:f,fullPage:true});
  const d=await p.evaluate(()=>{
    const vis=e=>{const r=e.getBoundingClientRect();const s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'};
    const els=[...document.querySelectorAll('button,a,input,[role=button]')].filter(vis).map(e=>{const r=e.getBoundingClientRect();return `${e.tagName.toLowerCase()} text="${(e.innerText||'').trim().replace(/\n/g,' ')}" aria-label="${e.getAttribute('aria-label')||''}" title="${e.title||''}" value="${e.value||''}" box=(${Math.round(r.x)},${Math.round(r.y)},${Math.round(r.width)},${Math.round(r.height)})`});
    const fs=[...new Set([...document.querySelectorAll('h1,h2,h3,p,span,li,label,button,input')].filter(vis).map(e=>getComputedStyle(e).fontSize))];
    return {time:new Date().toString(),text:document.body.innerText,sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,els,fs,url:location.href};
  });
  out.push(`## Step ${n}${suffix}\n- Action taken: ${action}\n- URL: ${d.url}\n- Device time: ${d.time}\n- Texts:\n\`\`\`\n${d.text}\n\`\`\`\n- Measurements: scrollWidth=${d.sw}, clientWidth=${d.cw}; font sizes in use: ${d.fs.join(', ')}\n- Interactive elements:\n${d.els.map(x=>'  - '+x).join('\n')}\n- Console/errors: ${log.splice(0).join(' ; ')||'none'}\n- Non-2xx/failed network: ${net.splice(0).join(' ; ')||'none'}\n- Screenshot: ${f}\n`);
}
// Step 1
await p.goto('http://localhost:8090',{waitUntil:'load'});
await p.waitForLoadState('networkidle').catch(()=>{});
await p.waitForTimeout(2000);
await rec(1,'Opened http://localhost:8090, waited for load + networkidle + 2 s');
// Step 2
const inp=p.locator('input').first();
await inp.click();
await inp.fill('Львів');
await inp.press('Enter');
await p.waitForTimeout(3000);
const typed=await inp.inputValue();
await rec(2,`Typed «Львів» in search field, pressed Enter. Field value read back: «${typed}»`);
// Step 3
await p.getByText('Львівська область, Україна').first().click();
await p.waitForTimeout(4000);
await rec(3,'Clicked result «Львів / Львівська область, Україна»','a-weather');
const fav=p.getByRole('button',{name:/Додати в обрані/});
const favCount=await fav.count();
let act='Clicked button «Додати в обрані»';
if(favCount) {await fav.first().click();} else act='Button «Додати в обрані» not found by role';
await p.waitForTimeout(1500);
await rec(3,act,'b-after-fav');
// Step 4
await p.getByRole('link',{name:'До пошуку'}).click();
await p.waitForTimeout(2000);
await rec(4,'Clicked link «До пошуку» (the page with the list «Обрані міста»)');
const hdr=`# TC-039 observations
Status: DONE
Browser/context: WebKit (Playwright), headless, viewport 375x812, isMobile, hasTouch, deviceScaleFactor 3, timezoneId Europe/Kyiv, locale uk-UA, fresh non-persistent context (no storage, no cache), service workers allowed. Profile dir runs/2026-12-06/profiles/TC-039 deleted before run (not used; context is fresh in-memory).
Service URL patterns used: allowed hosts: localhost (app), geocoding-api.open-meteo.com/v1/search and photon.komoot.io/api/ (city search, learned in throwaway context by typing «Львів»), api.open-meteo.com (weather service; treated as weather by host name). All other hosts were aborted (connection refused). Hosts actually blocked during run: ${[...new Set(blocked)].join(', ')||'none (no request to any other host was made)'}
## Setup
None (clean profile).
`;
fs.writeFileSync(`${D}/output/TC-039.md`,hdr+out.join('\n'));
await b.close();
