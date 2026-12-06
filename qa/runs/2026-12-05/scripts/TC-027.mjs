import { chromium } from '@playwright/test';
import fs from 'fs';
const D='runs/2026-12-05', E=D+'/evidence/TC-027', PR=D+'/profiles/TC-027';
const opts={viewport:{width:1280,height:800},locale:'uk-UA',timezoneId:'Europe/Kyiv'};
let out=['# TC-027 raw'];
function attach(p,log){
  p.on('console',m=>{if(['error','warning'].includes(m.type()))log.push('console '+m.type()+': '+m.text())});
  p.on('pageerror',e=>log.push('pageerror: '+e.message));
  p.on('dialog',d=>{log.push('dialog: '+d.message());d.dismiss()});
  p.on('response',r=>{const u=new URL(r.url());if(r.status()>=300)log.push(`net ${r.status()} ${u.host}${u.pathname}`)});
  p.on('requestfailed',r=>{const u=new URL(r.url());log.push(`netfail ${u.host}${u.pathname} ${r.failure()?.errorText}`)});
}
// Setup
{
  const c=await chromium.launchPersistentContext(PR,opts); const p=c.pages()[0]||await c.newPage(); let log=[]; attach(p,log);
  await p.goto('http://localhost:8090'); await p.waitForTimeout(1500);
  await p.fill('input','Львів'); await p.waitForTimeout(2500);
  out.push('SETUP after search:\n'+await p.evaluate(()=>document.body.innerText));
  await p.getByText('Львів').first().click(); await p.waitForTimeout(3500);
  const fav=p.getByRole('button',{name:/Додати в обрані/}); console.log('fav',await fav.count());
  await fav.first().click(); await p.waitForTimeout(1500);
  await p.screenshot({path:E+'/setup.png',fullPage:true});
  out.push('SETUP device time: '+await p.evaluate(()=>new Date().toString()));
  out.push('SETUP final text:\n'+await p.evaluate(()=>document.body.innerText));
  out.push('SETUP log: '+JSON.stringify(log));
  await c.close();
}
// Main
const c=await chromium.launchPersistentContext(PR,{...opts,offline:true}); const p=c.pages()[0]||await c.newPage(); let log=[]; attach(p,log);
async function rec(n){
  await p.waitForTimeout(2500);
  const f=`${E}/step-${n}.png`; await p.screenshot({path:f,fullPage:true});
  const d=await p.evaluate(()=>({t:new Date().toString(),txt:document.body.innerText,sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth}));
  out.push(`## Step ${n}\n- Device time: ${d.t}\n- scrollWidth/clientWidth: ${d.sw}/${d.cw}\n- Console/network:\n${log.map(l=>'  - '+l).join('\n')||'  - none'}\n- Screenshot: ${f}\n- Texts:\n\`\`\`\n${d.txt}\n\`\`\`\n`);
  log=[];
}
try{ await p.goto('http://localhost:8090',{timeout:30000}); }catch(e){ log.push('goto error: '+e.message.split('\n')[0]); }
await rec(1);
const txt=await p.evaluate(()=>document.body.innerText);
console.log('has Lviv weather?', /Львів/.test(txt));
const names=await p.evaluate(()=>[...document.querySelectorAll('button,a,[role=button]')].map(e=>(e.innerText||'').trim().replace(/\n/g,' | ')+' / aria='+e.getAttribute('aria-label')));
out.push('Step2 interactive elements before click: '+JSON.stringify(names));
try{ await p.locator('button,a,[role=button]',{hasText:'Львівська область'}).first().click({timeout:5000}); out.push('Step2 clicked favorite entry «Львів»'); }catch(e2){ out.push('Step2 NOT DONE: '+e2.message.split('\n')[0]); }
await rec(2);
fs.writeFileSync(D+'/output/TC-027-raw.md',out.join('\n'));
await c.close();
