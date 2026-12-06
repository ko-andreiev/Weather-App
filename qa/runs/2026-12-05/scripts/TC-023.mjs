import { chromium } from '@playwright/test';
import fs from 'fs';
const D='runs/2026-12-05', EV=`${D}/evidence/TC-023`;
const out=[];
const log=(s)=>{out.push(s);console.log(s)};
const browser=await chromium.launch({headless:true});
const ctx=await browser.newContext({viewport:{width:375,height:812},isMobile:true,hasTouch:true,deviceScaleFactor:3,timezoneId:'Europe/Kyiv',locale:'uk-UA'});
const page=await ctx.newPage();
const cons=[],bad=[],reqs=[];
page.on('console',m=>{if(['error','warning'].includes(m.type()))cons.push(m.type()+': '+m.text())});
page.on('pageerror',e=>cons.push('pageerror: '+e.message));
page.on('dialog',d=>{cons.push('dialog: '+d.message());d.dismiss()});
page.on('response',r=>{const u=new URL(r.url());reqs.push(r.status()+' '+u.host+u.pathname); if(r.status()>=400)bad.push(r.status()+' '+u.host+u.pathname)});
page.on('requestfailed',r=>{const u=new URL(r.url());bad.push('FAILED '+u.host+u.pathname)});
async function rec(n,suffix=''){
  await page.screenshot({path:`${EV}/step-${n}${suffix}.png`,fullPage:true});
  const info=await page.evaluate(()=>{
    const vis=e=>{const r=e.getBoundingClientRect();const s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'};
    const els=[...document.querySelectorAll('button,a,input,select,textarea,[role=button]')].filter(vis).map(e=>{const r=e.getBoundingClientRect();return `${e.tagName} "${(e.innerText||e.getAttribute('aria-label')||e.title||e.placeholder||'').trim().replace(/\s+/g,' ').slice(0,60)}" aria-label=${e.getAttribute('aria-label')} title=${e.title} [${Math.round(r.x)},${Math.round(r.y+scrollY)},${Math.round(r.width)},${Math.round(r.height)}]`});
    const fs=new Set();document.querySelectorAll('h1,h2,h3,p,span,div,li,button,input').forEach(e=>{if(e.children.length===0&&e.textContent.trim())fs.add(getComputedStyle(e).fontSize)});
    return {time:new Date().toString(),text:document.body.innerText,sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,sh:document.documentElement.scrollHeight,sy:scrollY,els,fs:[...fs]};
  });
  log(`## Step ${n}${suffix}\n- Device time: ${info.time}\n- scrollWidth/clientWidth: ${info.sw}/${info.cw}; scrollHeight ${info.sh}; scrollY ${info.sy}\n- Font sizes (leaf text): ${info.fs.join(', ')}\n- Interactive:\n${info.els.map(x=>'  - '+x).join('\n')}\n- Texts:\n\`\`\`\n${info.text}\n\`\`\`\n- Console: ${JSON.stringify(cons)}\n- Bad network: ${JSON.stringify(bad)}\n- Screenshot: ${EV}/step-${n}${suffix}.png`);
}
// Step 1
await page.goto('http://localhost:8090',{waitUntil:'load'});await page.waitForTimeout(2000);
await rec(1);
// Step 2
const input=page.locator('input').first();
await input.tap();await input.fill('Odessa');
await page.keyboard.press('Enter');
await page.waitForTimeout(3000);
await rec(2);
// Step 3
const cand=page.getByText(/Ukraine|Україна/i).first();
log('Ukraine option count: '+await page.getByText(/Ukraine|Україна/i).count());
await cand.tap();
await page.waitForTimeout(4000);
await rec(3);
// Step 4
const h=await page.evaluate(()=>document.documentElement.scrollHeight);
for(let y=0;y<=h;y+=300){await page.evaluate(y=>window.scrollTo(0,y),y);await page.waitForTimeout(300)}
await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));await page.waitForTimeout(800);
await rec(4);
await page.screenshot({path:`${EV}/step-4-viewport-end.png`});
log('Requests:\n'+[...new Set(reqs)].join('\n'));
fs.writeFileSync(`${D}/output/TC-023.raw.txt`,out.join('\n'));
await browser.close();
