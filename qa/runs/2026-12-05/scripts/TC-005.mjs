import { chromium } from '@playwright/test';
import fs from 'fs';
const D='runs/2026-12-05/evidence/TC-005/';
const b = await chromium.launch();
const ctx = await b.newContext({viewport:{width:1280,height:800},locale:'uk-UA',timezoneId:'Europe/Kyiv'});
const p = await ctx.newPage();
const logs=[]; 
p.on('console',m=>{if(['error','warning'].includes(m.type()))logs.push('console '+m.type()+': '+m.text())});
p.on('pageerror',e=>logs.push('pageerror: '+e.message));
p.on('dialog',async d=>{logs.push('dialog: '+d.message());await d.dismiss()});
p.on('response',r=>{if(r.status()>=300||r.status()<200){const u=new URL(r.url());logs.push('net '+r.status()+' '+u.host+u.pathname)}});
p.on('requestfailed',r=>{const u=new URL(r.url());logs.push('netfail '+u.host+u.pathname)});
const reqs=[]; p.on('request',r=>{const u=new URL(r.url()); if(!/\.(js|css|png|svg|ico|woff2?)$/.test(u.pathname)) reqs.push(r.method()+' '+u.host+u.pathname)});
const out=[];
async function rec(n,action){
  logs.length=0; reqs.length=0;
  const act=await action(); await p.waitForTimeout(3000);
  await p.screenshot({path:D+`step-${n}.png`,fullPage:true});
  const t=await p.evaluate(()=>({time:new Date().toString(),text:document.body.innerText,sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,val:document.querySelector('input')?.value,focus:document.activeElement?.tagName,valid:document.querySelector('input')?.validationMessage}));
  out.push(`## Step ${n}\n- Action taken: ${act}\n- Device time: ${t.time}\n- Input value: ${JSON.stringify(t.val)}; focused: ${t.focus}; input validationMessage: ${JSON.stringify(t.valid)}\n- Texts:\n\`\`\`\n${t.text}\n\`\`\`\n- Measurements: scrollWidth ${t.sw}, clientWidth ${t.cw}\n- Console/network: ${logs.join('; ')||'none'}\n- Requests (non-static): ${reqs.join('; ')||'none'}\n- Screenshot: ${D}step-${n}.png\n`);
}
await rec(1,async()=>{await p.goto('http://localhost:8090');return 'opened http://localhost:8090'});
await rec(2,async()=>{await p.locator('input').first().focus();await p.keyboard.press('Enter');return 'focused search field (empty), pressed Enter'});
await rec(3,async()=>{await p.locator('input').first().fill('     ');await p.keyboard.press('Enter');return 'typed 5 spaces, pressed Enter'});
await rec(4,async()=>{await p.locator('input').first().fill('Київ');await p.keyboard.press('Enter');return 'replaced field with «Київ», pressed Enter'});
fs.writeFileSync('runs/2026-12-05/output/TC-005.md',`# TC-005 observations\nStatus: DONE\nBrowser/context: Chromium headless, 1280x800, locale uk-UA, tz Europe/Kyiv, network on, fresh context (favorites empty)\nService URL patterns used: none routed\n## Setup\nNo setup. Page has one search input (type=search, no visible submit button found: only link "Погода" and the input); search submitted with Enter.\n`+out.join('\n'));
await b.close();
