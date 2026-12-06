import { chromium } from '@playwright/test';
import fs from 'fs';
const D='runs/2026-12-06', EV=`${D}/evidence/TC-002`;
fs.mkdirSync(EV,{recursive:true});
const b = await chromium.launch();
const c = await b.newContext({viewport:{width:1280,height:800},locale:'uk-UA',timezoneId:'Europe/Kyiv'});
const p = await c.newPage();
const log=[]; const bad=[];
p.on('console',m=>{if(['error','warning'].includes(m.type()))bad.push('console.'+m.type()+': '+m.text())});
p.on('pageerror',e=>bad.push('pageerror: '+e.message));
p.on('dialog',d=>{bad.push('dialog: '+d.message());d.dismiss()});
p.on('response',r=>{const u=new URL(r.url()); if(r.status()>=400) bad.push(`HTTP ${r.status()} ${u.host}${u.pathname}`); if(!/\.(js|css|woff2)$/.test(u.pathname)) reqs.push(`${r.status()} ${u.host}${u.pathname}${u.search.slice(0,80)}`)});
p.on('requestfailed',r=>bad.push('requestfailed '+r.url().slice(0,100)));
let reqs=[];
async function rec(name){
  await p.screenshot({path:`${EV}/${name}.png`,fullPage:true});
  const o = await p.evaluate(()=>({t:new Date().toString(),txt:document.body.innerText,sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,url:location.href}));
  const s=`### ${name}\n- URL: ${o.url}\n- Device time: ${o.t}\n- scrollWidth/clientWidth: ${o.sw}/${o.cw}\n- Requests since last record:\n${reqs.map(x=>'  - '+x).join('\n')||'  - none'}\n- Console/errors: ${bad.join(' || ')||'none'}\n- Screenshot: ${EV}/${name}.png\n- Visible text:\n\`\`\`\n${o.txt}\n\`\`\`\n`;
  reqs=[]; bad.length=0; log.push(s); console.log(s);
}
async function search(q){
  if(!(await p.locator('input[type=search]').count())){ await p.getByRole('link',{name:'Погода'}).click(); await p.waitForTimeout(1000); }
  const inp=p.locator('input[type=search]');
  await inp.fill(''); await inp.fill(q);
  await p.waitForTimeout(3500);
}
async function choose(name, regionRe){
  const l=p.locator('mat-nav-list a').filter({hasText:name}).filter({hasText:regionRe}).first();
  console.log('choose count', await p.locator('mat-nav-list a').filter({hasText:name}).filter({hasText:regionRe}).count());
  await l.click(); await p.waitForTimeout(4000);
}
// Step 1
await p.goto('http://localhost:8090'); await p.waitForTimeout(2000); await rec('step-1');
// Step 2
await search('Київ'); await rec('step-2-results');
await choose('Київ',/Місто Київ/); await rec('step-2');
// Step 3
await search('Kyiv'); await rec('step-3-results');
await choose('Київ',/Місто Київ/).catch(e=>console.log('ERR',e.message)); await rec('step-3');
// Step 4
await search('Lviv'); await rec('step-4-results');
await choose('Львів',/Львівська область/).catch(e=>console.log('ERR',e.message)); await rec('step-4');
// Step 5
await search('Токіо'); await rec('step-5-results');
await choose('Токіо',/Японія/).catch(e=>console.log('ERR',e.message)); await rec('step-5');
// Step 6
await search('Tokyo'); await rec('step-6-results');
await choose('Токіо',/Японія/).catch(e=>console.log('ERR',e.message)); await rec('step-6');
fs.writeFileSync(`${D}/output/TC-002.raw.md`, log.join('\n'));
await b.close();
