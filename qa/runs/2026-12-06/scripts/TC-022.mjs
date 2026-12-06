import { chromium } from '@playwright/test';
import fs from 'fs';
const D='runs/2026-12-06', E=D+'/evidence/TC-022';
const b = await chromium.launch();
const c = await b.newContext({viewport:{width:1280,height:800},locale:'uk-UA',timezoneId:'Europe/Kyiv'});
const p = await c.newPage();
const log=[];
p.on('console',m=>{if(['error','warning'].includes(m.type()))log.push('console.'+m.type()+': '+m.text())});
p.on('pageerror',e=>log.push('pageerror: '+e.message));
p.on('dialog',d=>{log.push('dialog: '+d.message());d.dismiss()});
p.on('requestfailed',r=>{const u=new URL(r.url());log.push('FAILED '+u.host+u.pathname+' '+r.failure()?.errorText)});
p.on('response',r=>{const u=new URL(r.url());if(r.status()>=300)log.push(r.status()+' '+u.host+u.pathname)});
const reqs=[];
p.on('request',r=>{const u=new URL(r.url());reqs.push(u.host+u.pathname)});
async function rec(n,label){
  await p.screenshot({path:`${E}/step-${n}${label||''}.png`,fullPage:true});
  const o={time:await p.evaluate(()=>new Date().toString()),
   text:await p.evaluate(()=>document.body.innerText),
   w:await p.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.clientWidth]),
   ctrls:await p.evaluate(()=>[...document.querySelectorAll('input,button,a,[role=button]')].map(e=>e.tagName+'|'+(e.innerText||e.getAttribute('aria-label')||e.placeholder||'')+'|val='+(e.value||'')).join('\n')),
   log:log.splice(0), reqs:reqs.splice(0)};
  console.log(`=== STEP ${n}${label||''} ===\n`+JSON.stringify(o,null,1).replace(/\\n/g,'\n'));
}
await p.goto('http://localhost:8090'); await p.waitForTimeout(2000); await rec(1);
await c.setOffline(true); await p.waitForTimeout(500); await rec(2);
await p.locator('input').first().fill('Київ'); await p.waitForTimeout(4000); await rec(3);
await c.setOffline(false); await p.waitForTimeout(1500); await rec(4);
const retry=p.getByRole('button',{name:/спробувати|повторити|ще раз/i});
console.log('retry count',await retry.count());
if(await retry.count()){await retry.first().click(); await p.waitForTimeout(1000); await rec(5,'-1s'); await p.waitForTimeout(4000); await rec(5);}
await b.close();
