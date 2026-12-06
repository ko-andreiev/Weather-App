import { chromium } from '@playwright/test';
import fs from 'fs';
const D='runs/2026-12-05', E=`${D}/evidence/TC-019`;
const b = await chromium.launch();
const c = await b.newContext({locale:'uk-UA',timezoneId:'Europe/Kyiv',viewport:{width:1280,height:800}});
let fail = true;
const log=[]; const reqs=[];
await c.route(/^https:\/\/api\.open-meteo\.com\//, r=>{ if(fail) r.fulfill({status:500,body:'{}'}); else r.continue(); });
const p = await c.newPage();
p.on('console', m=>{ if(['error','warning'].includes(m.type())) log.push(`console.${m.type()}: ${m.text()}`)});
p.on('pageerror', e=>log.push('pageerror: '+e.message));
p.on('dialog', d=>{log.push('dialog: '+d.message()); d.dismiss();});
p.on('response', r=>{ const u=new URL(r.url()); if(u.host!=='localhost:8090'||r.status()>=300) reqs.push(`${r.status()} ${u.host}${u.pathname}`)});
p.on('requestfailed', r=>{const u=new URL(r.url()); reqs.push(`FAILED ${u.host}${u.pathname}`)});
let out=[];
async function rec(n, label){
  await p.waitForTimeout(1500);
  await p.screenshot({path:`${E}/step-${n}.png`,fullPage:true});
  const t=await p.evaluate(()=>new Date().toString());
  const txt=await p.evaluate(()=>document.body.innerText);
  const w=await p.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.clientWidth]);
  out.push(`## Step ${n}\n- Action taken: ${label}\n- Device time: ${t}\n- Texts:\n\`\`\`\n${txt.slice(0,2500)}\n\`\`\`\n- Measurements: scrollWidth=${w[0]}, clientWidth=${w[1]}\n- Console/network: ${log.splice(0).join(' | ')||'none'}; ${reqs.splice(0).join(' | ')||'none'}\n- Screenshot: ${E}/step-${n}.png\n`);
}
await p.goto('http://localhost:8090'); await rec(1,'opened home page');
await p.locator('input').first().fill('Львів'); await p.waitForTimeout(2000);
const opt=p.locator('mat-nav-list a').first();
await opt.click(); await p.waitForTimeout(3000);
await rec(2,'typed «Львів», clicked result "Львів / Львівська область, Україна"');
fail=false;
await rec(3,'forecast service routing switched to pass-through (no page action)');
const btn=p.getByRole('button',{name:/повторити|спробувати|оновити/i}).first();
let a='no retry button found';
if(await btn.count()){ a='clicked button: '+(await btn.innerText()); await btn.click(); await p.waitForTimeout(3000);}
await rec(4,a);
fs.writeFileSync(`${D}/output/TC-019.md`, `# TC-019 observations\nStatus: DONE\nBrowser/context: Chromium headless, 1280x800, Europe/Kyiv, uk-UA, fresh context\nService URL patterns used: api.open-meteo.com (forecast; answered 500 via route, then continue). Search hosts geocoding-api.open-meteo.com and photon.komoot.io left untouched; chosen because the search probe showed only those two hosts for search.\n## Setup\nFresh context, empty storage.\n`+out.join('\n'));
await b.close();
