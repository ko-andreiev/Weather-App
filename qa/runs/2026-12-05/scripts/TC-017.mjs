import { chromium } from '@playwright/test';
import fs from 'fs';
const D='runs/2026-12-05', E=`${D}/evidence/TC-017`;
const browser = await chromium.launch();
const ctx = await browser.newContext({viewport:{width:1280,height:800},locale:'uk-UA',timezoneId:'Europe/Kyiv'});
const page = await ctx.newPage();
const cons=[], net=[], dialogs=[], reqs=[];
page.on('console',m=>{if(['error','warning'].includes(m.type()))cons.push(m.type()+': '+m.text())});
page.on('pageerror',e=>cons.push('pageerror: '+e.message));
page.on('dialog',async d=>{dialogs.push(d.message());await d.dismiss()});
page.on('requestfailed',r=>{const u=new URL(r.url());net.push(`FAILED ${u.host}${u.pathname} ${r.failure()?.errorText}`)});
page.on('response',r=>{const u=new URL(r.url());reqs.push(`${r.status()} ${u.host}${u.pathname}`);if(r.status()>=300||r.status()<200)net.push(`${r.status()} ${u.host}${u.pathname}`)});
let out='';
async function rec(n,action){
  await page.waitForTimeout(3000);
  await page.screenshot({path:`${E}/step-${n}.png`,fullPage:true});
  const dt=await page.evaluate(()=>new Date().toString());
  const txt=await page.evaluate(()=>document.body.innerText);
  const w=await page.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.clientWidth]);
  const ctrls=await page.evaluate(()=>[...document.querySelectorAll('button,a,input,[role=button]')].map(e=>`${e.tagName} "${(e.innerText||e.value||'').trim()}" aria="${e.getAttribute('aria-label')||''}" ph="${e.placeholder||''}"`));
  out+=`## Step ${n}\n- Action taken: ${action}\n- Device time: ${dt}\n- Texts:\n\`\`\`\n${txt}\n\`\`\`\n- Interactive: ${ctrls.join(' | ')}\n- scrollWidth/clientWidth: ${w[0]}/${w[1]}\n- Console: ${cons.splice(0).join(' ; ')||'none'}\n- Dialogs: ${dialogs.splice(0).join(' ; ')||'none'}\n- Non-2xx/failed: ${net.splice(0).join(' ; ')||'none'}\n- All requests so far: ${[...new Set(reqs.splice(0))].join(' ; ')}\n- Screenshot: ${E}/step-${n}.png\n`;
}
await page.goto('http://localhost:8090',{timeout:60000});
await rec(1,'opened home page');
async function find(n,q){
  const inp=page.locator('input[type=search], input[type=text], input:not([type])').first();
  await inp.click(); await inp.fill(''); await inp.fill(q);
  await page.keyboard.press('Enter');
  await rec(n,`typed «${q}» into the search field and pressed Enter`);
}
await find(2,'Qwxzvbnmkjh');
await find(3,'Ффщщжжюю');
await find(4,'Київ');
fs.writeFileSync(`${D}/output/TC-017.md`,`# TC-017 observations\nStatus: DONE\nBrowser/context: Chromium headless, 1280x800, uk-UA, Europe/Kyiv, network on, fresh profile\nService URL patterns used: none (no failures injected)\n## Setup\nFresh context, favorites empty.\n${out}`);
await browser.close();
