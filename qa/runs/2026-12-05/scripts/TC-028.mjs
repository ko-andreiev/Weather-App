import { chromium } from '@playwright/test';
import fs from 'fs';
const D='runs/2026-12-05', E=D+'/evidence/TC-028';
const b = await chromium.launch();
const c = await b.newContext({viewport:{width:1280,height:800},locale:'uk-UA',timezoneId:'Europe/Kyiv'});
const p = await c.newPage();
const log=[];
p.on('console',m=>{if(['error','warning'].includes(m.type()))log.push('CONSOLE '+m.type()+': '+m.text())});
p.on('pageerror',e=>log.push('PAGEERROR '+e.message));
p.on('dialog',d=>{log.push('DIALOG '+d.message());d.dismiss()});
p.on('requestfailed',r=>{const u=new URL(r.url());log.push('FAILED '+u.host+u.pathname+' '+r.failure()?.errorText)});
p.on('response',r=>{const u=new URL(r.url());if(r.status()>=300||u.host!=='localhost:8090')log.push('RESP '+r.status()+' '+u.host+u.pathname)});
p.on('request',r=>{const u=new URL(r.url());if(u.host!=='localhost:8090')log.push('REQ '+u.host+u.pathname)});
async function rec(n,suffix=''){
  await p.screenshot({path:`${E}/step-${n}${suffix}.png`,fullPage:true});
  const o=await p.evaluate(()=>({t:new Date().toString(),txt:document.body.innerText,sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,
   els:[...document.querySelectorAll('button,a,input,[role=button]')].map(e=>{const r=e.getBoundingClientRect();return (e.innerText||e.getAttribute('aria-label')||e.placeholder||e.title||'').trim()+' ['+e.tagName+'] '+Math.round(r.x)+','+Math.round(r.y)+','+Math.round(r.width)+'x'+Math.round(r.height)})}));
  const l=log.splice(0);
  return `- Device time: ${o.t}\n- Texts:\n\`\`\`\n${o.txt}\n\`\`\`\n- Interactive: ${JSON.stringify(o.els)}\n- Measurements: scrollWidth=${o.sw}, clientWidth=${o.cw}\n- Console/network: ${l.length?l.join('; '):'none'}\n- Screenshot: ${E}/step-${n}${suffix}.png\n`;
}
let out='';
await p.goto('http://localhost:8090'); await p.waitForTimeout(2000);
out+='## Step 1\n- Action taken: opened http://localhost:8090\n'+await rec(1);
// step 2
const inp=p.locator('input').first();
await inp.click(); await inp.pressSequentially('Київ',{delay:80}); await p.waitForTimeout(2500);
out+='## Step 2\n- Action taken: typed «Київ» in the search field\n'+await rec(2,'a-search');
await p.locator('a').filter({hasText:/Місто Київ, Україна/}).first().click(); await p.waitForTimeout(4000);
out+='- Action taken: clicked result «Київ, Місто Київ, Україна»; url='+p.url()+'\n'+await rec(2,'b-weather');
await p.getByRole('button',{name:/Додати в обрані/}).first().click(); await p.waitForTimeout(1500);
out+='- Action taken: clicked «Додати в обрані»\n'+await rec(2,'c-fav');
// step 3
await c.setOffline(true); await p.waitForTimeout(1500);
out+='## Step 3\n- Action taken: context.setOffline(true)\n'+await rec(3);
// step 4
out+='## Step 4\n- Action taken: clicked «До пошуку» (offline), then typed «Tokyo»\n';
await p.getByRole('link',{name:/До пошуку/}).click(); await p.waitForTimeout(1500);
out+=await rec(4,'a-after-back');
const inp2=p.locator('input').first(); await inp2.click(); await inp2.pressSequentially('Tokyo',{delay:80}); await p.waitForTimeout(4000);
out+=await rec(4,'b-tokyo');
const btns=await p.getByRole('button').allInnerTexts();
out+=`- buttons: ${JSON.stringify(btns)}\n`;
const head=`# TC-028 observations\nStatus: DONE\nBrowser/context: Chromium headless, 1280x800, uk-UA, Europe/Kyiv, fresh non-persistent context\nService URL patterns used: none routed; offline via context.setOffline(true) at step 3. Non-localhost hosts seen are listed in per-step console/network lines.\n## Setup\nFresh context, empty favorites, no previous visit.\n`;
fs.writeFileSync(D+'/output/TC-028.md',head+out);
await b.close();
