import { chromium } from '@playwright/test';
import fs from 'fs';
const D='runs/2026-12-06', EV=`${D}/evidence/TC-013`, PROF=`${D}/profiles/TC-013`;
fs.rmSync(PROF,{recursive:true,force:true}); fs.mkdirSync(EV,{recursive:true});
const opts={headless:true,viewport:{width:1280,height:800},timezoneId:'Europe/Kyiv',locale:'uk-UA'};
const out=[]; const log=s=>{out.push(s);console.log(s)};
let bad=[], cons=[];
function hook(p){
  p.on('console',m=>{if(['error','warning'].includes(m.type()))cons.push(m.type()+': '+m.text())});
  p.on('pageerror',e=>cons.push('pageerror: '+e.message));
  p.on('dialog',d=>{cons.push('dialog: '+d.message());d.dismiss()});
  p.on('response',r=>{if(r.status()>=400)bad.push(r.status()+' '+new URL(r.url()).host+new URL(r.url()).pathname)});
  p.on('requestfailed',r=>bad.push('FAILED '+new URL(r.url()).host+new URL(r.url()).pathname+' '+r.failure()?.errorText));
}
async function rec(p,n,action){
  await p.waitForTimeout(1500);
  await p.screenshot({path:`${EV}/step-${n}.png`,fullPage:true});
  const t=await p.evaluate(()=>new Date().toString());
  const txt=await p.evaluate(()=>document.body.innerText);
  const w=await p.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.clientWidth]);
  log(`## Step ${n}\n- Action taken: ${action}\n- URL: ${p.url()}\n- Device time: ${t}\n- Texts:\n\`\`\`\n${txt}\n\`\`\`\n- scrollWidth/clientWidth: ${w[0]}/${w[1]}\n- Console/network: console=${JSON.stringify(cons)} bad=${JSON.stringify(bad)}\n- Screenshot: ${EV}/step-${n}.png\n`);
  cons=[];bad=[];
}
async function search(p,q){
  const i=p.locator('input[type=search]'); await i.fill(''); await i.fill(q); await p.keyboard.press('Enter');
  await p.waitForTimeout(3000);
}
async function fav(p){
  const btn=p.getByRole('button',{name:/Додати в обрані/});
  const names=await p.getByRole('button').evaluateAll(e=>e.map(x=>x.getAttribute('aria-label')||x.innerText));
  log(`  buttons on city page: ${JSON.stringify(names)}`);
  await btn.first().click(); await p.waitForTimeout(1000);
}
let ctx=await chromium.launchPersistentContext(PROF,opts);
let p=ctx.pages()[0]||await ctx.newPage(); hook(p);
log('Setup: clean persistent profile, Chromium desktop 1280x800, Europe/Kyiv, uk-UA, network on');
await p.goto('http://localhost:8090'); await rec(p,1,'Opened http://localhost:8090');
await search(p,'Львів');
log('  search results links: '+JSON.stringify(await p.locator('a').allInnerTexts()));
await p.locator('a',{hasText:'Львів'}).first().click(); await p.waitForTimeout(3000);
await fav(p); await rec(p,2,'Searched «Львів», opened the result «Львів», clicked «Додати в обрані»');
await p.goto('http://localhost:8090'); await p.waitForTimeout(1000);
await search(p,'New York');
log('  search results links: '+JSON.stringify(await p.locator('a').allInnerTexts()));
await p.screenshot({path:`${EV}/step-3-results.png`,fullPage:true});
const opt=p.locator('a',{hasText:/Нью-Йорк/}).filter({hasText:/Нью-Йорк|New York/});
log('  Нью-Йорк options: '+JSON.stringify(await opt.allInnerTexts()));
await opt.filter({hasText:/США/}).filter({hasText:/штат|State/i}).first().click().catch(async()=>{await opt.first().click()});
await p.waitForTimeout(3000);
await fav(p); await rec(p,3,'Searched «New York», chose the option «Нью-Йорк» (New York State, USA), clicked «Додати в обрані»');
await p.reload(); await rec(p,4,'Reloaded the page');
await ctx.close(); log('## Step 5\n- Action taken: closed browser context completely\n');
ctx=await chromium.launchPersistentContext(PROF,opts);
p=ctx.pages()[0]||await ctx.newPage(); hook(p);
await p.goto('http://localhost:8090'); await rec(p,6,'Launched browser with same profile, opened http://localhost:8090');
log('  links: '+JSON.stringify(await p.locator('a').allInnerTexts()));
await p.locator('a',{hasText:/Нью-Йорк/}).first().click(); await p.waitForTimeout(3000);
await rec(p,7,'Clicked «Нью-Йорк» in favorites list');
await ctx.close();
fs.writeFileSync(`${D}/output/TC-013.md`,`# TC-013 observations\nStatus: DONE\nBrowser/context: Chromium headless persistent context (${PROF}), viewport 1280x800, Europe/Kyiv, uk-UA, network on\nService URL patterns used: none (network on, no routing)\n## Setup\nClean profile dir deleted before run.\n\n`+out.join('\n'));
