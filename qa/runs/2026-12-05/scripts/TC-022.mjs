import { chromium } from '@playwright/test';
import fs from 'fs';
const D='runs/2026-12-05', E=`${D}/evidence/TC-022`;
const browser = await chromium.launch();
const ctx = await browser.newContext({viewport:{width:1280,height:800},locale:'uk-UA',timezoneId:'Europe/Kyiv'});
const page = await ctx.newPage();
const logs=[], net=[];
let cur='setup';
page.on('console',m=>{if(['error','warning'].includes(m.type()))logs.push(`[${cur}] console ${m.type()}: ${m.text()}`)});
page.on('pageerror',e=>logs.push(`[${cur}] pageerror: ${e.message}`));
page.on('dialog',async d=>{logs.push(`[${cur}] dialog: ${d.message()}`);await d.dismiss()});
page.on('requestfailed',r=>{const u=new URL(r.url());net.push(`[${cur}] FAILED ${u.host}${u.pathname} ${r.failure()?.errorText}`)});
page.on('response',r=>{if(r.status()>=300){const u=new URL(r.url());net.push(`[${cur}] ${r.status()} ${u.host}${u.pathname}`)}});
let out=[];
async function snap(n,extra=''){
  cur='step '+n;
  await page.waitForTimeout(1500);
  await page.screenshot({path:`${E}/step-${n}.png`,fullPage:true});
  const t=await page.evaluate(()=>({time:new Date().toString(),text:document.body.innerText,sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,
    inter:[...document.querySelectorAll('button,a,input,[role=button]')].filter(e=>e.offsetParent!==null).map(e=>({tag:e.tagName,text:(e.innerText||e.value||'').trim(),aria:e.getAttribute('aria-label'),ph:e.getAttribute('placeholder'),title:e.title}))}));
  out.push(`## Step ${n}\n- Action taken: ${extra}\n- Device time: ${t.time}\n- Texts:\n\`\`\`\n${t.text}\n\`\`\`\n- Interactive: ${JSON.stringify(t.inter)}\n- Measurements: scrollWidth=${t.sw}, clientWidth=${t.cw}\n- Screenshot: ${E}/step-${n}.png`);
}
// step 1
await page.goto('http://localhost:8090',{waitUntil:'load'});
await snap(1,'Opened http://localhost:8090 with network on');
// step 2
await ctx.setOffline(true);
await snap(2,'setOffline(true)');
// step 3
let a3='';
const input=page.locator('input').first();
try{
  await input.click({timeout:5000});
  await input.pressSequentially('Київ',{delay:80});
  a3='Clicked search input and typed «Київ» key by key; input value='+await input.inputValue()+'; no Enter pressed';
}catch(e){a3='NOT DONE: '+e.message}
await snap(3,a3);
// step 4
await ctx.setOffline(false);
await snap(4,'setOffline(false)');
// step 5
let a5='';
const retry=page.getByText('Спробувати ще',{exact:true});
try{
  if(await retry.count()){a5='Clicked element with text «Спробувати ще» (tag '+await retry.first().evaluate(e=>e.tagName)+')';await retry.first().click({timeout:5000})}
  else a5='NOT DONE: no retry element with text found'
}catch(e){a5='NOT DONE: '+e.message}
await snap(5,a5);
await page.waitForTimeout(3000);
await page.screenshot({path:`${E}/step-5-3s.png`,fullPage:true});
out.push(`- Extra after 3s: ${E}/step-5-3s.png; text:\n\`\`\`\n${await page.evaluate(()=>document.body.innerText)}\n\`\`\``);
fs.writeFileSync(`${D}/output/TC-022.md`,`# TC-022 observations\nStatus: DONE\nBrowser/context: Chromium headless, 1280x800, uk-UA, Europe/Kyiv, non-persistent\nService URL patterns used: none (setOffline only)\n## Setup\nNone.\n${out.join('\n')}\n\n## Console/network\n${logs.join('\n')||'no console errors/warnings'}\n${net.join('\n')||'no failed/non-2xx requests'}\n`);
await browser.close();
