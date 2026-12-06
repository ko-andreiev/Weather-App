import { chromium } from '@playwright/test';
import fs from 'fs';
const D='runs/2026-12-05', EV=`${D}/evidence/TC-029`;
const browser = await chromium.launch({headless:true});
const ctx = await browser.newContext({viewport:{width:1280,height:800},locale:'uk-UA',timezoneId:'Europe/Kyiv',permissions:['geolocation'],geolocation:{latitude:50.4501,longitude:30.5234}});
const page = await ctx.newPage();
const cons=[],net=[],dlg=[];
page.on('console',m=>{if(['error','warning'].includes(m.type()))cons.push(m.type()+': '+m.text())});
page.on('pageerror',e=>cons.push('pageerror: '+e.message));
page.on('dialog',async d=>{dlg.push(d.type()+': '+d.message());await d.dismiss()});
page.on('response',r=>{const u=new URL(r.url());if(r.status()>=300||r.status()<200)net.push(`${r.status()} ${u.host}${u.pathname}`)});
page.on('requestfailed',r=>{const u=new URL(r.url());net.push(`FAILED ${u.host}${u.pathname}`)});
const reqs=[];page.on('request',r=>{const u=new URL(r.url());if(u.host!=='localhost:8090')reqs.push(`${r.method()} ${u.host}${u.pathname}`)});
async function rec(n,tag=''){
  await page.screenshot({path:`${EV}/step-${n}${tag}.png`,fullPage:true});
  const o=await page.evaluate(()=>({time:new Date().toString(),text:document.body.innerText,sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,
   els:[...document.querySelectorAll('button,a,input,[role=button]')].filter(e=>e.offsetParent!==null).map(e=>({t:(e.innerText||e.value||'').trim(),aria:e.getAttribute('aria-label'),title:e.getAttribute('title'),ph:e.getAttribute('placeholder')}))}));
  console.log(`--- step ${n}${tag}\nTIME ${o.time}\nSW/CW ${o.sw}/${o.cw}\nTEXT:\n${o.text}\nELS ${JSON.stringify(o.els)}\nCONSOLE ${JSON.stringify(cons)}\nNET ${JSON.stringify(net)}\nEXT REQS ${JSON.stringify(reqs)}\nDIALOGS ${JSON.stringify(dlg)}`);
}
await page.goto('http://localhost:8090',{waitUntil:'load'});
await page.waitForTimeout(1000);
await rec(1);
await page.waitForTimeout(10000);
await rec(2);
const btn = process.env.BTN;
if(btn){
  await page.getByText(btn,{exact:true}).first().click();
  await page.waitForTimeout(3000);
  await rec(3);
  await page.waitForTimeout(3000);
  await rec(3,'-3s');
}
await browser.close();
