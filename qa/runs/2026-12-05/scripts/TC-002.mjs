import { chromium } from '@playwright/test';
import fs from 'fs';
const D='runs/2026-12-05', EV=D+'/evidence/TC-002';
const b = await chromium.launch();
const c = await b.newContext({viewport:{width:1280,height:800},locale:'uk-UA',timezoneId:'Europe/Kyiv'});
const p = await c.newPage();
let log=[];
p.on('console',m=>{if(['error','warning'].includes(m.type()))log.push('console.'+m.type()+': '+m.text())});
p.on('pageerror',e=>log.push('pageerror: '+e.message));
p.on('dialog',async d=>{log.push('dialog: '+d.message());await d.dismiss()});
p.on('response',r=>{const u=new URL(r.url());if(r.status()>=400)log.push('HTTP '+r.status()+' '+u.host+u.pathname)});
p.on('requestfailed',r=>{const u=new URL(r.url());log.push('FAILED '+u.host+u.pathname+' '+r.failure()?.errorText)});
p.on('request',r=>{const u=new URL(r.url());if(/api|search|forecast/.test(u.host+u.pathname))log.push('req '+u.host+u.pathname+' '+decodeURIComponent(u.search.slice(0,70)))});
let out=[];
async function rec(n,label,extra=''){
  await p.waitForTimeout(1500);
  await p.screenshot({path:`${EV}/step-${n}.png`,fullPage:true});
  const dt=await p.evaluate(()=>new Date().toString());
  const txt=await p.evaluate(()=>document.body.innerText);
  const w=await p.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.clientWidth]);
  out.push(`## Step ${n}\n- Action taken: ${label}\n- Device time: ${dt}\n- Measurements: scrollWidth=${w[0]}, clientWidth=${w[1]}\n- Console/network:\n${log.map(l=>'  - '+l).join('\n')||'  - (none)'}\n- Texts:\n\`\`\`\n${txt}\n\`\`\`\n${extra}- Screenshot: ${EV}/step-${n}.png\n`);
  log=[];
}
async function search(q){
  if(!(await p.locator('input').count())){await p.getByText('До пошуку').first().click();await p.waitForTimeout(800);} const i=p.locator('input').first(); await i.fill(''); await i.fill(q); await p.keyboard.press('Enter'); await p.waitForTimeout(3000);
}
async function options(){ return await p.evaluate(()=>[...document.querySelectorAll('button,li,[role=option],a')].map(e=>e.innerText.replace(/\n/g,' / ')).filter(t=>t)); }
async function pick(name,region){
  const loc=p.locator('button,li,[role=option],a').filter({hasText:name}).filter({hasText:region});
  const n=await loc.count(); let desc=`matching options: ${n}`;
  if(n){ await loc.first().click(); await p.waitForTimeout(3500);} else desc+=' (not found)';
  return desc;
}
await p.goto('http://localhost:8090'); await p.waitForTimeout(1500);
await rec(1,'opened home page');
await search('Київ'); let o=await options();
let d=await pick('Київ','Місто Київ'); await rec(2,'searched «Київ», chose «Київ / Місто Київ, Україна»; '+d,'- Options list before choosing: '+JSON.stringify(o)+'\n');
await search('Kyiv'); o=await options();
d=await pick('Kyiv','місто Київ'); if(d.includes('not found')) d+=' ; '+await pick('Київ','Місто Київ');
await rec(3,'searched «Kyiv»; '+d,'- Options list before choosing: '+JSON.stringify(o)+'\n');
await search('Lviv'); o=await options();
let n=await p.locator('button,li,[role=option],a').filter({hasText:/Львів|Lviv/}).count();
d=await pick('Львів','Львівська'); if(d.includes('not found')) d=await pick('Lviv','');
await rec(4,'searched «Lviv»; '+d,'- Options list before choosing: '+JSON.stringify(o)+'\n');
await search('Токіо'); o=await options();
d=await pick('Токіо','Японія'); await rec(5,'searched «Токіо», chose Japan option; '+d,'- Options list before choosing: '+JSON.stringify(o)+'\n');
await search('Tokyo'); o=await options();
d=await pick('Tokyo','Japan'); if(d.includes('not found')) d+=' ; (no option with Latin name Tokyo for Japan; chose the Japan option shown as «Токіо, Японія») '+await pick('Токіо','Японія');
await rec(6,'searched «Tokyo», chose Japan option; '+d,'- Options list before choosing: '+JSON.stringify(o)+'\n');
fs.writeFileSync(D+'/output/TC-002.md',`# TC-002 observations\nStatus: DONE\nBrowser/context: Chromium headless, 1280x800, locale uk-UA, timezone Europe/Kyiv, network on, fresh profile (favorites empty)\nService URL patterns used: none blocked/altered (requests observed: geocoding-api.open-meteo.com search, photon.komoot.io search)\n## Setup\nFresh browser context.\n`+out.join('\n'));
await b.close();
