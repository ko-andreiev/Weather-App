import { chromium } from '@playwright/test';
import fs from 'fs';
const D='runs/2026-12-06/evidence/TC-025';
const b = await chromium.launch();
const c = await b.newContext({viewport:{width:1280,height:800},timezoneId:'Europe/Kyiv',locale:'uk-UA'});
const p = await c.newPage();
const logs=[];
p.on('console',m=>{if(['error','warning'].includes(m.type()))logs.push(`console.${m.type()}: ${m.text()}`)});
p.on('pageerror',e=>logs.push('pageerror: '+e.message));
p.on('dialog',async d=>{logs.push('dialog: '+d.message());await d.dismiss()});
p.on('response',r=>{if(r.status()>=300||r.status()<200){const u=new URL(r.url());logs.push(`resp ${r.status()} ${u.host}${u.pathname}`)}});
p.on('requestfailed',r=>{const u=new URL(r.url());logs.push(`reqfailed ${u.host}${u.pathname} ${r.failure()?.errorText}`)});
let out='';
async function rec(n,label,wait=1500){
  await p.waitForTimeout(wait);
  await p.screenshot({path:`${D}/step-${n}${label}.png`,fullPage:true});
  const o=await p.evaluate(()=>({t:new Date().toString(),txt:document.body.innerText,sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,url:location.href,
    ints:[...document.querySelectorAll('button,a,input,[role=button]')].map(e=>(e.innerText||e.getAttribute('aria-label')||e.title||e.placeholder||'').trim().replace(/\n/g,' / '))}));
  out+=`\n### Step ${n}${label} snapshot\n- URL: ${o.url}\n- Device time: ${o.t}\n- scrollWidth/clientWidth: ${o.sw}/${o.cw}\n- Interactive: ${JSON.stringify(o.ints)}\n- Text:\n\`\`\`\n${o.txt}\n\`\`\`\n- Console/network since last snapshot: ${logs.splice(0).join(' | ')||'none'}\n- Screenshot: ${D}/step-${n}${label}.png\n`;
  return o;
}
async function act(name,fn){try{await fn();out+=`\n- Action (${name}): done\n`}catch(e){out+=`\n- Action (${name}): FAILED ${e.message.split('\n')[0]}\n`}}
out+='# raw log\n';
// step 1
await p.goto('http://localhost:8090'); await rec(1,'');
// step 2
await act('search Tokyo',async()=>{const i=p.locator('input').first();await i.fill('Tokyo');await i.press('Enter');await p.waitForSelector('text=Токіо, Японія',{timeout:15000})});
await rec(2,'-results');
await act('choose Токіо Японія',async()=>{await p.locator('a',{hasText:'Токіо, Японія'}).first().click()});
await rec(2,'-weather',4000);
// step 3
await act('add to favorites',async()=>{await p.getByRole('button',{name:/Додати в обрані/}).first().click()});
await rec(3,'');
// step 4
await c.setOffline(true); out+='\n- Action (offline on): done\n';
await rec(4,'');
// step 5: open from favorites (favorites list is on the home page; go there via in-app link first)
await act('go to home via До пошуку',async()=>{await p.getByRole('link',{name:'До пошуку'}).click({timeout:5000})});
await rec(5,'-home',2000);
await act('open Токіо from favorites',async()=>{
  const el=p.locator('a',{hasText:'Токіо'}); out+=`\n- links with Токіо: ${await el.count()}\n`;
  await el.last().click({timeout:5000})});
await rec(5,'',3000); await rec(5,'-8s',5000);
// step 6
await c.setOffline(false); out+='\n- Action (offline off): done\n';
await rec(6,'');
// step 7
await act('retry',async()=>{await p.getByRole('button',{name:/Спробувати ще/i}).first().click({timeout:5000})});
await rec(7,'',4000);
fs.writeFileSync('runs/2026-12-06/output/TC-025-raw.md',out);
await b.close();
