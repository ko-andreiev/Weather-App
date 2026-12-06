import { chromium } from '@playwright/test';
import fs from 'fs';
const D='runs/2026-12-05', EV=`${D}/evidence/TC-024`;
fs.mkdirSync(EV,{recursive:true});
const out=[];const log=s=>{out.push(s);console.log(s)};
const browser=await chromium.launch({headless:true});
const ctx=await browser.newContext({viewport:{width:375,height:812},isMobile:true,hasTouch:true,deviceScaleFactor:3,timezoneId:'Europe/Kyiv',locale:'uk-UA'});
const page=await ctx.newPage();
let cons=[],bad=[];
page.on('console',m=>{if(['error','warning'].includes(m.type()))cons.push(m.type()+': '+m.text().slice(0,200))});
page.on('pageerror',e=>cons.push('pageerror: '+e.message));
page.on('dialog',d=>{cons.push('dialog: '+d.message());d.dismiss()});
page.on('response',r=>{if(r.status()<200||r.status()>=300){const u=new URL(r.url());bad.push(r.status()+' '+u.host+u.pathname)}});
page.on('requestfailed',r=>{const u=new URL(r.url());bad.push('FAILED '+u.host+u.pathname)});
async function rec(n,action,suffix=''){
  await page.waitForTimeout(2000);
  await page.screenshot({path:`${EV}/step-${n}${suffix}.png`,fullPage:true});
  const info=await page.evaluate(()=>{
    const vis=e=>{const r=e.getBoundingClientRect();const s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'};
    const els=[...document.querySelectorAll('button,a,input,select,textarea,[role=button]')].filter(vis).map(e=>{const r=e.getBoundingClientRect();return `${e.tagName} "${(e.innerText||'').trim().replace(/\s+/g,' ').slice(0,60)}" aria-label=${e.getAttribute('aria-label')} title=${e.title||null} [${Math.round(r.x)},${Math.round(r.y+scrollY)},${Math.round(r.width)},${Math.round(r.height)}]`});
    const fs=new Set();document.querySelectorAll('h1,h2,h3,p,span,div,li,button,a,input').forEach(e=>{if(e.children.length===0&&e.textContent.trim())fs.add(getComputedStyle(e).fontSize)});
    return {time:new Date().toString(),text:document.body.innerText,sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,els,fs:[...fs],url:location.href,ls:JSON.stringify(Object.fromEntries(Object.entries(localStorage))).slice(0,800)};
  });
  log(`## Step ${n}${suffix}\n- Action taken: ${action}\n- URL: ${info.url}\n- Device time: ${info.time}\n- Measurements: scrollWidth=${info.sw}, clientWidth=${info.cw}; leaf font sizes: ${info.fs.join(', ')}\n- Interactive:\n${info.els.map(x=>'  - '+x).join('\n')}\n- Texts:\n\`\`\`\n${info.text.slice(0,2500)}\n\`\`\`\n- localStorage: ${info.ls}\n- Console/network: console=${JSON.stringify(cons)}; non-2xx/failed=${JSON.stringify(bad)}\n- Screenshot: ${EV}/step-${n}${suffix}.png`);
  cons=[];bad=[];
}
async function search(q){const i=page.getByLabel('Назва міста');await i.tap();await i.fill('');await i.fill(q);await page.waitForTimeout(2500);}
async function pick(re){await page.locator('a',{hasText:re}).first().tap();await page.waitForTimeout(3000);}
async function addFav(){await page.getByRole('button',{name:/Додати в обрані/}).tap();await page.waitForTimeout(800);}
async function toSearch(){await page.getByRole('link',{name:'До пошуку'}).tap();await page.waitForTimeout(1200);}

await page.goto('http://localhost:8090',{waitUntil:'load'});
await rec(1,'Opened home page');

// Step 2
const s2=[];
await search('Львів');await pick(/Львів/);await addFav();await page.screenshot({path:`${EV}/step-2a-lviv.png`,fullPage:true});
s2.push('Львів: '+JSON.stringify(await page.evaluate(()=>document.body.innerText.slice(0,120))));
await toSearch();
await search('Tokyo');await pick(/Японія/);await addFav();await page.screenshot({path:`${EV}/step-2b-tokyo.png`,fullPage:true});
s2.push('Tokyo (Японія): '+JSON.stringify(await page.evaluate(()=>document.body.innerText.slice(0,120))));
await toSearch();
await search('Харків');await pick(/Харківська область/);await addFav();
s2.push('Харків: added');
await rec(2,'Searched and added «Львів», «Tokyo» (option Токіо, Японія), «Харків» (option Харківська область, Україна) to favorites; '+s2.join(' | '));
// Step 3
await toSearch();
await search('Llanfairpwllgwyngyll');
await page.screenshot({path:`${EV}/step-3-results.png`,fullPage:true});
await pick(/Велика Британія/);
await rec(3,'Searched Llanfairpwllgwyngyll, chose option «Llanfairpwllgwyngyll, Уельс, Велика Британія» (only option), viewed weather','-weather');
await addFav();
await rec(3,'Clicked «Додати в обрані»');
// Step 4
await toSearch();
await rec(4,'Returned to home page where the favorites list is shown');
// Step 5
await page.locator('a',{hasText:'Токіо'}).first().tap();
await page.waitForTimeout(3000);
await rec(5,'Tapped «Токіо» in favorites');
// Step 6
await page.getByRole('link',{name:'До пошуку'}).tap();await page.waitForTimeout(1500);
const rm=page.getByRole('button',{name:/Львів/});
log('Buttons mentioning Львів: '+await rm.count()+' '+JSON.stringify(await rm.evaluateAll(a=>a.map(e=>e.getAttribute('aria-label')||e.innerText))));
await rm.first().tap();await page.waitForTimeout(1000);
await rec(6,'Returned to home page, removed «Львів» from favorites via its remove button');
fs.writeFileSync(`${D}/output/TC-024.md`,`# TC-024 observations\nStatus: DONE\nBrowser/context: Chromium headless, 375x812, isMobile, hasTouch, DPR 3, locale uk-UA, tz Europe/Kyiv, network on, fresh non-persistent context\nService URL patterns used: none (no routing)\n\n`+out.join('\n\n')+'\n');
await browser.close();
