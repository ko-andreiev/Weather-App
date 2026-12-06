import { chromium } from '@playwright/test';
import fs from 'fs';
const D='runs/2026-12-06', EV=D+'/evidence/TC-003';
fs.rmSync(D+'/profiles/TC-003',{recursive:true,force:true});
const ctx = await chromium.launchPersistentContext(D+'/profiles/TC-003',{headless:true,viewport:{width:1280,height:800},locale:'uk-UA',timezoneId:'Europe/Kyiv'});
const p = ctx.pages()[0]||await ctx.newPage();
const logs=[];
p.on('console',m=>{if(['error','warning'].includes(m.type()))logs.push('console.'+m.type()+': '+m.text())});
p.on('pageerror',e=>logs.push('pageerror: '+e.message));
p.on('dialog',d=>{logs.push('dialog: '+d.message());d.dismiss()});
p.on('response',r=>{if(r.status()>=300||r.status()<200){const u=new URL(r.url());logs.push('http '+r.status()+' '+u.host+u.pathname)}});
p.on('requestfailed',r=>{const u=new URL(r.url());logs.push('failed '+u.host+u.pathname+' '+r.failure()?.errorText)});
const reqs=[];
p.on('request',r=>{const u=new URL(r.url());if(!/\.(js|css|png|svg|ico|woff2?)$/.test(u.pathname))reqs.push(u.host+u.pathname+decodeURIComponent(u.search))});
async function rec(n,note){
  await p.screenshot({path:`${EV}/step-${n}.png`,fullPage:true});
  const o={action:note,time:await p.evaluate(()=>new Date().toString()),text:await p.evaluate(()=>document.body.innerText),
   sw:await p.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.clientWidth]),
   interactive:await p.evaluate(()=>[...document.querySelectorAll('button,a,input,[role=button],[role=option],li')].filter(e=>e.offsetParent).map(e=>e.tagName+'|'+(e.getAttribute('aria-label')||'')+'|'+(e.value||'')+'|'+e.innerText.slice(0,80).replace(/\n/g,' / ')).join('\n')),
   logs:logs.splice(0),reqs:reqs.splice(0),url:p.url()};
  console.log('=== STEP',n,'\n',JSON.stringify(o,null,1));
}
async function search(q){
  const inp=p.locator('input').first();
  await inp.fill('');
  await inp.fill(q);
  await p.waitForTimeout(3000);
}
await p.goto('http://localhost:8090'); await p.waitForTimeout(2000);
await rec(1,'opened home page');
await search("Кам'янець-Подільський");
await p.getByRole('link',{name:/Хмельницька/}).first().click(); await p.waitForTimeout(5000);
await rec(2,"typed Кам'янець-Подільський (U+0027), one option offered (Хмельницька область), clicked it, waited 5s");
await p.getByRole('link',{name:'Погода'}).first().click(); await p.waitForTimeout(1500);
await rec('3pre','returned to home via Погода link');
await search("Кам\u2019янець-Подільський");
await rec(3,'typed Кам’янець-Подільський (U+2019), waited 3s');
await p.getByRole('link',{name:'Погода'}).first().click(); await p.waitForTimeout(1500);
await search("Кам\u02bcянець-Подільський");
await rec(4,'returned home via Погода link, typed Камʼянець-Подільський (U+02BC), waited 3s');
await ctx.close();
