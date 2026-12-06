import { chromium } from '@playwright/test';
import fs from 'fs';
const D='runs/2026-12-05', EV=`${D}/evidence/TC-014`, PROF=`${D}/profiles/TC-014`;
fs.rmSync(PROF,{recursive:true,force:true});
fs.mkdirSync(EV,{recursive:true});
const out=[];
const log=(s='')=>{out.push(s);console.log(s)};
const opts={headless:true,viewport:{width:1280,height:800},timezoneId:'Europe/Kyiv',locale:'uk-UA'};
let ctx,page,issues=[];
async function open(){
  ctx=await chromium.launchPersistentContext(PROF,opts);
  page=ctx.pages()[0]||await ctx.newPage();
  issues=[];
  page.on('console',m=>{if(['error','warning'].includes(m.type()))issues.push(`console.${m.type()}: ${m.text()}`)});
  page.on('pageerror',e=>issues.push('pageerror: '+e.message));
  page.on('dialog',d=>{issues.push('dialog: '+d.message());d.dismiss()});
  page.on('response',r=>{if(r.status()>=400)issues.push(`HTTP ${r.status()} ${new URL(r.url()).host}${new URL(r.url()).pathname}`)});
  page.on('requestfailed',r=>issues.push(`FAILED ${new URL(r.url()).host}${new URL(r.url()).pathname} ${r.failure()?.errorText}`));
}
async function rec(name,extra=''){
  await page.waitForTimeout(700);
  await page.screenshot({path:`${EV}/${name}.png`,fullPage:true});
  const t=await page.evaluate(()=>new Date().toString());
  const txt=await page.evaluate(()=>document.body.innerText);
  const m=await page.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.clientWidth]);
  const btns=await page.evaluate(()=>[...document.querySelectorAll('button')].map(e=>(e.getAttribute('aria-label')||e.innerText).trim()));
  log(`- Device time: ${t}\n- URL: ${page.url()}\n- Buttons (aria-label/text): ${JSON.stringify(btns)}\n- Measurements: scrollWidth=${m[0]}, clientWidth=${m[1]}\n- Console/network: ${issues.length?JSON.stringify(issues):'none'}\n- Texts:\n${txt.split('\n').filter(Boolean).slice(0,40).map(l=>'    '+l).join('\n')}\n- Screenshot: ${EV}/${name}.png${extra}`);
  issues=[];
}
async function home(){ await page.goto('http://localhost:8090'); await page.waitForTimeout(1500); }
async function searchOpen(q,region){
  await page.locator('input').first().fill(q); await page.waitForTimeout(2500);
  const links=await page.locator('a[href^="/city/"]').allInnerTexts();
  log(`  search "${q}" results: ${JSON.stringify(links.map(s=>s.replace(/\n/g,', ')))}`);
  await page.locator('a[href^="/city/"]',{hasText:region}).first().click();
  await page.waitForTimeout(3000);
}
async function fav(){
  const add=page.getByRole('button',{name:'Додати в обрані'});
  const rem=page.getByRole('button',{name:/^Прибрати з обраних/});
  log(`  favorite buttons on city page: add=${await add.count()}, remove=${await rem.count()}`);
  if(await add.count()){await add.click();await page.waitForTimeout(800);log('  clicked "Додати в обрані"');}
}
log('# TC-014 observations\nStatus: DONE\nBrowser/context: Chromium headless persistent context, 1280x800, tz Europe/Kyiv, locale uk-UA, profile '+PROF+' (fresh, empty)\nService URL patterns used: none (network on, no routing)\n## Setup\nFresh empty profile dir created.');

log('## Step 1');
await open(); await home(); log('- Action taken: opened http://localhost:8090'); await rec('step-1');

log('## Step 2');
log('- Action taken: for each city: searched, chose result, pressed add-to-favorites');
for (const [q,reg,tag] of [['Львів','Львівська область, Україна','lviv'],['Одеса','Одеська область, Україна','odesa'],['Tokyo','Japan|Японія','tokyo']]) {
  await home();
  await page.locator('input').first().fill(q); await page.waitForTimeout(2500);
  const links=await page.locator('a[href^="/city/"]').allInnerTexts();
  log(`  search "${q}" results: ${JSON.stringify(links.map(s=>s.replace(/\n/g,', ')))}`);
  await page.locator('a[href^="/city/"]',{hasText:new RegExp(reg)}).first().click();
  await page.waitForTimeout(3000);
  await fav();
  await rec(`step-2-${tag}`);
}
await home(); log('  home page after adding three:'); await rec('step-2-home');

log('## Step 3');
log('- Action taken: searched "Lviv", opened Lviv (Ukraine) result, looked at favorite control');
await home();
await page.locator('input').first().fill('Lviv'); await page.waitForTimeout(2500);
const l3=await page.locator('a[href^="/city/"]').allInnerTexts();
log(`  search "Lviv" results: ${JSON.stringify(l3.map(s=>s.replace(/\n/g,', ')))}`);
await rec('step-3-search');
await page.locator('a[href^="/city/"]',{hasText:/Львівська область|Lviv Oblast|Ukraine|Україна/}).first().click();
await page.waitForTimeout(3000);
await fav();
await rec('step-3-city');
await home(); log('  home page after step 3:'); await rec('step-3-home');

log('## Step 4');
log('- Action taken: on home page, pressed remove on «Одеса» in favorites');
await page.getByRole('button',{name:/^Прибрати з обраних: Одеса/}).click();
await page.waitForTimeout(1000);
await rec('step-4');

log('## Step 5');
await ctx.close(); log('- Action taken: closed browser, relaunched with same profile, opened home page');
await open(); await home(); await rec('step-5');
await ctx.close();
fs.writeFileSync(`${D}/output/TC-014.md`,out.join('\n')+'\n');
