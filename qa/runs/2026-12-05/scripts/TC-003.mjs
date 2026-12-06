import { chromium } from '@playwright/test';
import fs from 'fs';
const D='runs/2026-12-05'; const E=`${D}/evidence/TC-003`;
const b = await chromium.launch();
const c = await b.newContext({viewport:{width:1280,height:800},timezoneId:'Europe/Kyiv',locale:'uk-UA'});
const p = await c.newPage();
const log=[]; const net=[]; const dlg=[];
p.on('console',m=>{if(['error','warning'].includes(m.type()))log.push(m.type()+': '+m.text())});
p.on('pageerror',e=>log.push('pageerror: '+e.message));
p.on('dialog',d=>{dlg.push(d.message());d.dismiss()});
p.on('response',r=>{const u=new URL(r.url()); if(r.status()>=400||u.host!=='localhost:8090')net.push(`${r.status()} ${u.host}${u.pathname}`)});
p.on('requestfailed',r=>{const u=new URL(r.url());net.push(`FAILED ${u.host}${u.pathname}`)});
p.on('request',r=>{const u=new URL(r.url()); if(u.host!=='localhost:8090')net.push(`REQ ${u.host}${u.pathname}`)});
let out='';
async function rec(n,action,extra=''){
  await p.waitForTimeout(500);
  await p.screenshot({path:`${E}/step-${n}.png`,fullPage:true});
  const m=await p.evaluate(()=>({t:new Date().toString(),txt:document.body.innerText,sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,val:document.querySelector('input')?.value}));
  out+=`## Step ${n}\n- Action taken: ${action}\n- Device time: ${m.t}\n- Input value: ${JSON.stringify(m.val)}\n- Texts:\n\`\`\`\n${m.txt}\n\`\`\`\n- Measurements: scrollWidth=${m.sw}, clientWidth=${m.cw}\n- Console/network: console=${JSON.stringify(log)}; dialogs=${JSON.stringify(dlg)}; network(non-local/non-2xx/failed so far)=${JSON.stringify(net)}\n${extra}- Screenshot: ${E}/step-${n}.png\n\n`;
  log.length=0; net.length=0;
}
await p.goto('http://localhost:8090'); await p.waitForTimeout(1500);
await rec(1,'Opened home page');
async function search(q){
  if(!(await p.locator('input').count())){ const h=p.locator('a',{hasText:'Погода'}).first(); await h.click(); await p.waitForTimeout(1500); out+='(Search input not on screen; clicked header link «Погода» to return to home before typing)\n\n'; }
  const i=p.locator('input').first(); await i.fill(''); await i.click(); await i.pressSequentially(q,{delay:50}); await p.waitForTimeout(3000);
}
await search("Кам'янець-Подільський");
await rec('2a',"Typed «Кам'янець-Подільський» (U+0027)");
// list options
const opts=await p.evaluate(()=>[...document.querySelectorAll('[role=option],li,mat-option,button,a')].map(e=>(e.innerText||'').trim()).filter(Boolean));
out+=`(candidate clickable/list texts: ${JSON.stringify(opts)})\n\n`;
let clicked='';
const khm=p.locator('[role=option],li,mat-option,button,a').filter({hasText:'Хмельницька'}).first();
if(await khm.count()){clicked=(await khm.innerText()).replace(/\n/g,' | ');await khm.click();await p.waitForTimeout(3000);}
await rec(2,`Chose option containing «Хмельницька»: ${JSON.stringify(clicked)||'none found'}`);
await search("Кам’янець-Подільський");
await rec(3,'Cleared input, typed «Кам’янець-Подільський» (U+2019)');
await search("Камʼянець-Подільський");
await rec(4,'Cleared input, typed «Камʼянець-Подільський» (U+02BC)');
fs.writeFileSync(`${D}/output/TC-003.md`,`# TC-003 observations\nStatus: DONE\nBrowser/context: Chromium headless, 1280x800, tz Europe/Kyiv, locale uk-UA, network on, fresh context (favorites empty)\nService URL patterns used: none (no routing/blocking)\n## Setup\nFresh context, no saved data.\n\n`+out);
await b.close();
