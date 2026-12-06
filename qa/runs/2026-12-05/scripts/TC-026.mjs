import { chromium } from '@playwright/test';
import fs from 'fs';
const D='runs/2026-12-05', E=D+'/evidence/TC-026';
const b = await chromium.launch();
const c = await b.newContext({viewport:{width:1280,height:800},locale:'uk-UA',timezoneId:'Europe/Kyiv'});
const p = await c.newPage();
let log=[];
p.on('console',m=>{if(['error','warning'].includes(m.type()))log.push('console '+m.type()+': '+m.text())});
p.on('pageerror',e=>log.push('pageerror: '+e.message));
p.on('dialog',d=>{log.push('dialog: '+d.message());d.dismiss()});
p.on('response',r=>{const u=new URL(r.url());if(r.status()>=300||u.host!=='localhost:8090')log.push(`net ${r.status()} ${u.host}${u.pathname}`)});
p.on('requestfailed',r=>{const u=new URL(r.url());log.push(`netfail ${u.host}${u.pathname} ${r.failure()?.errorText}`)});
let out=[];
async function rec(n,label=''){
  await p.waitForTimeout(1500);
  const f=`${E}/step-${n}${label}.png`;
  await p.screenshot({path:f,fullPage:true});
  const d=await p.evaluate(()=>({t:new Date().toString(),txt:document.body.innerText,sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth}));
  out.push(`## Step ${n}${label}\n- Device time: ${d.t}\n- scrollWidth/clientWidth: ${d.sw}/${d.cw}\n- Console/network:\n${log.map(l=>'  - '+l).join('\n')||'  - none'}\n- Screenshot: ${f}\n- Texts:\n\`\`\`\n${d.txt}\n\`\`\`\n`);
  log=[];
}
await p.goto('http://localhost:8090'); await rec(1);
await p.fill('input','Honolulu'); await p.waitForTimeout(2500);
await p.getByText('Гонолулу',{exact:true}).first().click(); await p.waitForTimeout(3000); await rec(2);
const fav=p.getByRole('button',{name:/Додати в обрані/});
console.log('fav buttons',await fav.count());
await fav.first().click(); await rec(3);
await c.route(/^https:\/\/api\.open-meteo\.com\//, r=>{log.push('ROUTED 500 '+r.request().url().split('?')[0]);r.fulfill({status:500,body:'error'})});
out.push('## Step 4\n- Action: route https://api.open-meteo.com/* -> 500 installed\n');
await p.reload(); await rec(5,'-after-reload');
const item=p.getByText('Гонолулу').first();
await p.evaluate(()=>0);
const favItem=p.locator('text=Обрані міста').locator('xpath=following::*[contains(.,"Гонолулу")][1]');
try{ await p.getByRole('button',{name:/Гонолулу/}).first().click({timeout:5000}); }catch(e){ log.push('click via button failed, trying text'); await p.getByText('Гонолулу').first().click(); }
await p.waitForTimeout(4000); await rec(5,'-after-open');
fs.writeFileSync(D+'/output/TC-026-raw.md',out.join('\n'));
await b.close();
