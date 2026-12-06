import { chromium } from '@playwright/test';
import fs from 'fs';
const D='runs/2026-12-05', EV=D+'/evidence/TC-021';
const b = await chromium.launch();
const c = await b.newContext({viewport:{width:1280,height:800},locale:'uk-UA',timezoneId:'Europe/Kyiv'});
let mode='hang';
const log=[]; const reqs=[];
await c.route('**://api.open-meteo.com/**', route=>{
  if(mode==='hang') return; // never fulfilled
  if(mode==='empty') return route.fulfill({status:200, contentType:'application/json', body:'{}'});
  return route.continue();
});
const p = await c.newPage();
p.on('console', m=>{if(['error','warning'].includes(m.type())) log.push('console.'+m.type()+': '+m.text().slice(0,300));});
p.on('pageerror', e=>log.push('pageerror: '+e.message.slice(0,300)));
p.on('dialog', d=>{log.push('dialog: '+d.message()); d.dismiss();});
p.on('requestfailed', r=>{const u=new URL(r.url()); log.push('failed '+u.host+u.pathname+' '+(r.failure()?.errorText))});
p.on('response', r=>{const u=new URL(r.url()); if(r.status()>=300||u.host!=='localhost:8090') log.push('resp '+r.status()+' '+u.host+u.pathname)});
p.on('request', r=>{const u=new URL(r.url()); if(u.host!=='localhost:8090') reqs.push(((Date.now()-t0)/1000).toFixed(1)+'s '+u.host+u.pathname)});
const t0=Date.now();
let out='';
async function rec(n, label){
  await p.screenshot({path:`${EV}/step-${n}.png`, fullPage:true});
  const s = await p.evaluate(()=>({t:new Date().toString(), txt:document.body.innerText, sw:document.documentElement.scrollWidth, cw:document.documentElement.clientWidth}));
  out+=`## ${label}\n- Device time: ${s.t}\n- scrollWidth/clientWidth: ${s.sw}/${s.cw}\n- Texts:\n\`\`\`\n${s.txt.slice(0,1500)}\n\`\`\`\n- Console/network since last record:\n${log.splice(0).map(x=>'  - '+x).join('\n')||'  - (none)'}\n- Screenshot: ${EV}/step-${n}.png\n\n`;
}
// Step 1
await p.goto('http://localhost:8090'); await p.waitForTimeout(1000);
await rec(1,'Step 1 (open home page)');
// Step 2
await p.fill('input','Львів'); await p.waitForTimeout(2500);
await rec('2a','Step 2a (after typing «Львів», results)');
await p.getByText('Львівська область').first().click();
for (const s of [1,3,10]) { await p.waitForTimeout(s===1?1000:(s===3?2000:7000)); await rec(`2-${s}s`,`Step 2 +${s}s after choosing result`); }
// Step 3: wait 30s total from choose
await p.waitForTimeout(20000);
await rec(3,'Step 3 (about 30 s after choosing result)');
// Step 4+5
mode='empty';
out+='## Step 4\n- Action: forecast route now fulfills status 200, body {}\n\n';
const btn = await p.evaluate(()=>[...document.querySelectorAll('button,a,[role=button]')].map(e=>e.innerText||e.ariaLabel));
out+='- Visible buttons/links before retry: '+JSON.stringify(btn)+'\n\n';
const retry = p.getByRole('button',{name:/спробувати|повторити|ще раз/i}).first();
await retry.click(); await p.waitForTimeout(1000);
await rec('5-1s','Step 5 +1s after Retry');
await p.waitForTimeout(3000);
await rec(5,'Step 5 +4s after Retry');
// Step 6+7
mode='normal';
out+='## Step 6\n- Action: forecast route now passes through to the real service\n\n';
const btn2 = await p.evaluate(()=>[...document.querySelectorAll('button,a,[role=button]')].map(e=>e.innerText||e.ariaLabel));
out+='- Visible buttons/links before retry: '+JSON.stringify(btn2)+'\n\n';
await p.getByRole('button',{name:/спробувати|повторити|ще раз/i}).first().click(); await p.waitForTimeout(1000);
await rec('7-1s','Step 7 +1s after Retry');
await p.waitForTimeout(3000);
await rec(7,'Step 7 +4s after Retry');
out+='## Network requests to external hosts (time since start)\n'+reqs.map(x=>'- '+x).join('\n')+'\n';
fs.writeFileSync(D+'/output/TC-021.raw.md', out);
await b.close();
