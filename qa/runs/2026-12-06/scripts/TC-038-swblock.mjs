import { webkit } from '@playwright/test';
import fs from 'fs';
const EV='runs/2026-12-06/evidence/TC-038/swblock/';
const b = await webkit.launch();
const ctx = await b.newContext({viewport:{width:375,height:812},isMobile:true,hasTouch:true,deviceScaleFactor:3,timezoneId:'Europe/Kyiv',locale:'uk-UA',serviceWorkers:'block'});
let first=true;
await ctx.route('**/*', async route=>{
  const req=route.request();
  if(first && req.resourceType()==='document'){first=false; return route.continue();}
  await new Promise(r=>setTimeout(r,5000));
  try{await route.continue();}catch(e){}
});
const p = await ctx.newPage();
const t0=Date.now(); const ts=()=>((Date.now()-t0)/1000).toFixed(1)+'s';
const logs=[];
p.on('console',m=>{if(['error','warning'].includes(m.type()))logs.push(`[${ts()}] console.${m.type()}: ${m.text()}`)});
p.on('pageerror',e=>logs.push(`[${ts()}] pageerror: ${e.message}`));
p.on('dialog',d=>{logs.push(`[${ts()}] dialog: ${d.message()}`);d.dismiss()});
p.on('requestfinished',async r=>{const res=await r.response();const u=new URL(r.url());if(res&&res.status()>=300)logs.push(`[${ts()}] ${res.status()} ${u.host+u.pathname}`)});
p.on('requestfailed',r=>{const u=new URL(r.url());logs.push(`[${ts()}] FAILED ${u.host+u.pathname} ${r.failure()?.errorText}`)});
const reqs=[];
const st=new Map();p.on('request',r=>{st.set(r,Date.now());});p.on('requestfinished',r=>{const u=new URL(r.url());reqs.push(`start ${((st.get(r)-t0)/1000).toFixed(1)}s dur ${((Date.now()-st.get(r))/1000).toFixed(1)}s ${r.resourceType()} ${u.host+u.pathname}`)});
async function snap(name){
  await p.screenshot({path:EV+name+'.png',fullPage:true});
  const d=await p.evaluate(()=>{
    const vis=e=>{const r=e.getBoundingClientRect();const s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'};
    const els=[...document.querySelectorAll('button,a,input,select,textarea,[role=button]')].filter(vis).map(e=>{const r=e.getBoundingClientRect();return `${e.tagName} text="${(e.innerText||'').trim().slice(0,40)}" aria="${e.getAttribute('aria-label')||''}" title="${e.title||''}" value="${e.value||''}" box=[${[r.x,r.y,r.width,r.height].map(n=>Math.round(n*10)/10)}]`});
    const fs=[...document.querySelectorAll('h1,h2,p,input,span,li')].slice(0,12).map(e=>e.tagName+':'+getComputedStyle(e).fontSize);
    return {time:new Date().toString(),text:document.body?document.body.innerText:'(no body)',sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,els,fs};
  });
  const out=`### ${name} (t=${ts()})\nDevice time: ${d.time}\nscrollWidth=${d.sw} clientWidth=${d.cw}\nFont sizes: ${d.fs.join(', ')}\nElements:\n${d.els.join('\n')}\nText:\n${d.text}\n`;
  fs.appendFileSync(EV+'snapshots.txt',out+'\n');
  console.log(out);
}
fs.writeFileSync(EV+'snapshots.txt','');
// Step 1
await p.goto('http://localhost:8090',{waitUntil:'commit'});
await p.waitForLoadState('domcontentloaded');
await snap('step-1');
await p.waitForTimeout(3000); await snap('step-1-3s');
await p.waitForTimeout(7000); await snap('step-1-10s');
// Step 2
const inp=p.locator('input').first();
await inp.waitFor({timeout:30000});
await inp.tap(); await inp.pressSequentially('Львів',{delay:50});
await p.waitForTimeout(500); await snap('step-2-typed');
await inp.press('Enter');
await p.waitForTimeout(500); await snap('step-2-after-submit-0.5s');
await p.waitForTimeout(6000); await snap('step-2-6.5s');
await p.waitForTimeout(6000); await snap('step-2-12.5s');
// Step 3
const opt=p.getByText('Львівська область',{exact:false}).first();
await opt.tap();
await p.waitForTimeout(500); await snap('step-3-after-choose');
await p.waitForTimeout(6000); await snap('step-3-6.5s');
await p.waitForTimeout(6000); await snap('step-3-12.5s');
const star=p.getByRole('button',{name:/Додати в обрані/}).first();
await star.waitFor({timeout:30000});
await star.tap();
await p.waitForTimeout(500); await snap('step-3-after-fav');
await p.waitForTimeout(6000); await snap('step-3-fav-6.5s');
// Step 4
await p.waitForTimeout(6000);
await snap('step-3-fav-12.5s');
const t4=p.getByRole('link',{name:/Погода/}).first();
const back=p.getByRole('link',{name:/До пошуку/}).first();
await back.tap();
await p.waitForTimeout(500); await snap('step-4-after-back-0.5s');
await p.waitForTimeout(6000); await snap('step-4-6.5s');
fs.writeFileSync('runs/2026-12-06/evidence/TC-038/swblock/requests.txt',reqs.join('\n'));
fs.writeFileSync('runs/2026-12-06/evidence/TC-038/swblock/logs.txt',logs.join('\n'));
await b.close();
