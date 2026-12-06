import { webkit } from '@playwright/test';
import fs from 'fs';
const R='runs/2026-12-06', prof='/tmp/claude-1000/-home-pcone-----------weather-app-qa/4d299168-eead-4731-9db9-c7c77cbfdf5c/scratchpad/prof-TC040', ev=R+'/evidence/TC-040';
const opts={viewport:{width:375,height:812},isMobile:true,hasTouch:true,deviceScaleFactor:3,timezoneId:'Europe/Kyiv',locale:'uk-UA'};
const out=[];const log=(...a)=>{const s=a.join(' ');console.log(s);out.push(s)};
let issues=[];
function attach(p,tag){
  p.on('console',m=>{if(['error','warning'].includes(m.type()))issues.push(`[${tag}] console ${m.type()}: ${m.text()}`)});
  p.on('pageerror',e=>issues.push(`[${tag}] pageerror: ${e.message}`));
  p.on('dialog',d=>{issues.push(`[${tag}] dialog: ${d.message()}`);d.dismiss()});
  p.on('requestfailed',r=>issues.push(`[${tag}] failed: ${new URL(r.url()).host+new URL(r.url()).pathname} ${r.failure()?.errorText}`));
  p.on('response',r=>{if(r.status()>=300||r.status()<200){const u=new URL(r.url());issues.push(`[${tag}] ${r.status()} ${u.host+u.pathname}`)}});
}
async function snap(p,name){
  await p.screenshot({path:`${ev}/${name}.png`,fullPage:true});
  const d=await p.evaluate(()=>({
    time:new Date().toString(),
    text:document.body.innerText,
    sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,
    el:[...document.querySelectorAll('button,a,input,[role=button]')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0}).map(e=>{const r=e.getBoundingClientRect();return `${e.tagName} "${(e.innerText||'').trim().slice(0,40)}" aria=${e.getAttribute('aria-label')} title=${e.title} ph=${e.placeholder||''} box=${[r.x,r.y,r.width,r.height].map(Math.round)}`}),
    fs:[...new Set([...document.querySelectorAll('h1,h2,h3,p,span,li,button,a,div')].filter(e=>e.children.length===0&&e.innerText?.trim()).slice(0,60).map(e=>getComputedStyle(e).fontSize))]
  }));
  log(`Device time: ${d.time}`);log(`Texts:\n${d.text}`);log(`scrollWidth=${d.sw} clientWidth=${d.cw}`);
  log(`Interactive:\n${d.el.join('\n')}`);log(`font-sizes: ${d.fs.join(', ')}`);
  log(`Console/network issues so far: ${issues.length?'\n'+issues.join('\n'):'none'}`);issues=[];
  log(`Screenshot: ${ev}/${name}.png`);
}
// SETUP
log('## Setup');
let ctx=await webkit.launchPersistentContext(prof,opts);
let p=ctx.pages()[0]||await ctx.newPage();attach(p,'setup');
await p.goto('http://localhost:8090',{waitUntil:'load'});
await p.waitForTimeout(3000);
const inp=p.locator('input').first();
await inp.click();await inp.fill('Львів');await inp.press('Enter');
await p.waitForTimeout(3000);
log('setup after search:\n'+await p.evaluate(()=>document.body.innerText));
log('setup elements: '+(await p.evaluate(()=>[...document.querySelectorAll('button,a,[role=button],[role=option],li')].map(e=>e.tagName+'|'+(e.innerText||e.ariaLabel||'').trim().slice(0,60)))).join(' ;; '));
await p.screenshot({path:`${ev}/setup-search.png`,fullPage:true});

await p.getByRole('link',{name:/Львів/}).first().click();
await p.waitForTimeout(5000);
log('setup weather page:\n'+await p.evaluate(()=>document.body.innerText));
log('setup elements: '+(await p.evaluate(()=>[...document.querySelectorAll('button,a,[role=button]')].map(e=>e.tagName+'|'+(e.innerText||'').trim().slice(0,40)+'|'+e.getAttribute('aria-label')))).join(' ;; '));
await p.screenshot({path:`${ev}/setup-weather.png`,fullPage:true});
await p.getByRole('button',{name:/Додати в обрані/}).first().click();
await p.waitForTimeout(2000);
log('setup after fav:\n'+await p.evaluate(()=>document.body.innerText));
await p.screenshot({path:`${ev}/setup-fav.png`,fullPage:true});
log('setup url: '+p.url());
log('setup SW: '+await p.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistrations();return r.map(x=>x.active?.state).join(',')}));
await ctx.close();
// PHASE 2
log('## Step 1');
ctx=await webkit.launchPersistentContext(prof,{...opts,offline:true});
p=ctx.pages()[0]||await ctx.newPage();attach(p,'s1');
try{await p.goto('http://localhost:8090',{waitUntil:'load',timeout:30000});}catch(e){log('goto error: '+e.message.split('\n')[0])}
await p.waitForTimeout(4000);
log('URL: '+p.url());
await snap(p,'step-1');
log('## Step 2');
log('favorites heading visible without action: '+await p.getByText(/Обрані міста/).first().isVisible().catch(()=>false));
await snap(p,'step-2');
log('## Step 3');
log('link count: '+await p.getByRole('link',{name:/Львів/}).count());
try{await p.getByRole('link',{name:/Львів/}).first().click({timeout:10000});}catch(e){log('click error: '+e.message.split('\n')[0])}
await p.waitForTimeout(5000);
log('URL: '+p.url());
await snap(p,'step-3');
await ctx.close();
fs.writeFileSync(R+'/output/TC-040.raw.txt',out.join('\n'));
