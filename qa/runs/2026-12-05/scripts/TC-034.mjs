import { chromium } from '@playwright/test';
import fs from 'fs';
const D='runs/2026-12-05', E=D+'/evidence/TC-034';
const browser = await chromium.launch();
const ctx = await browser.newContext({viewport:{width:1280,height:800}, timezoneId:'Europe/Kyiv', locale:'uk-UA', permissions:['geolocation'], geolocation:{latitude:50.45,longitude:30.52}});
await ctx.addInitScript(()=>{
  const err=(s,e)=>{ setTimeout(()=>e && e({code:2,message:'Position unavailable',POSITION_UNAVAILABLE:2,PERMISSION_DENIED:1,TIMEOUT:3}),0); };
  navigator.geolocation.getCurrentPosition = err;
  navigator.geolocation.watchPosition = (s,e)=>{err(s,e);return 1;};
});
const page = await ctx.newPage();
const log=[]; const net=[];
page.on('console',m=>{ if(['error','warning'].includes(m.type())) log.push('console.'+m.type()+': '+m.text()); });
page.on('pageerror',e=>log.push('pageerror: '+e.message));
page.on('dialog',async d=>{log.push('dialog: '+d.message()); await d.dismiss();});
page.on('response',r=>{const u=new URL(r.url()); net.push(r.status()+' '+u.host+u.pathname+(u.search?'?'+u.search.slice(1,60):''));});
page.on('requestfailed',r=>{const u=new URL(r.url()); net.push('FAILED '+u.host+u.pathname);});
let out='';
async function rec(n,suffix=''){
  await page.screenshot({path:`${E}/step-${n}${suffix}.png`,fullPage:true});
  const t=await page.evaluate(()=>new Date().toString());
  const txt=await page.evaluate(()=>document.body.innerText);
  const w=await page.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.clientWidth]);
  out+=`- Device time: ${t}\n- Texts:\n\`\`\`\n${txt}\n\`\`\`\n- scrollWidth/clientWidth: ${w.join('/')}\n- Console/errors: ${JSON.stringify(log)}\n- Network (non-2xx or all):\n${net.map(x=>'  '+x).join('\n')}\n- Screenshot: ${E}/step-${n}${suffix}.png\n`;
}
out+='## Step 1\n- Action taken: opened http://localhost:8090\n';
await page.goto('http://localhost:8090',{waitUntil:'load'}); await page.waitForTimeout(1000);
await rec(1);
out+='## Step 2\n- Action taken: waited 10 s\n';
await page.waitForTimeout(10000);
await rec(2);
out+='## Step 3\n';
const inputs = await page.$$eval('input',els=>els.map(e=>({type:e.type,ph:e.placeholder,al:e.getAttribute('aria-label')})));
out+=`- inputs: ${JSON.stringify(inputs)}\n`;
const input = page.locator('input[type=search], input[type=text], input:not([type])').first();
await input.fill('Київ');
await page.keyboard.press('Enter');
await page.waitForTimeout(3000);
await page.screenshot({path:`${E}/step-3-results.png`,fullPage:true});
out+=`- Results text after search:\n\`\`\`\n${await page.evaluate(()=>document.body.innerText)}\n\`\`\`\n`;
const opt = page.getByText(/місто Київ/i).first();
let clicked=false;
try{ await opt.click({timeout:5000}); clicked=true;}catch(e){ out+='- could not click option: '+e.message.split('\n')[0]+'\n'; }
out+=`- Action taken: typed «Київ», Enter, clicked option containing "місто Київ": ${clicked}\n`;
await page.waitForTimeout(4000);
await rec(3);
fs.writeFileSync(D+'/output/TC-034.md','# TC-034 observations\nStatus: DONE\nBrowser/context: Chromium headless, 1280x800, Europe/Kyiv, uk-UA, geolocation granted; getCurrentPosition/watchPosition replaced to return error code 2 "Position unavailable"\nService URL patterns used: none routed (network on)\n## Setup\nnone (fresh context, no previous visit)\n'+out);
await browser.close();
