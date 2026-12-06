import { chromium } from '@playwright/test';
import fs from 'fs';
const D='runs/2026-12-06', PROF=`${D}/profiles/TC-016`, EV=`${D}/evidence/TC-016`, APP='http://localhost:8090';
fs.rmSync(PROF,{recursive:true,force:true}); fs.mkdirSync(EV,{recursive:true});
const opts=(extra={})=>({headless:true,viewport:{width:1280,height:800},timezoneId:'Europe/Kyiv',locale:'uk-UA',...extra});
const log=[];
const L=(...a)=>{const s=a.join(' ');console.log(s);log.push(s)};
function attach(p,tag){
  p.on('console',m=>{if(['error','warning'].includes(m.type()))L(`[${tag}] console.${m.type()}: ${m.text()}`)});
  p.on('pageerror',e=>L(`[${tag}] pageerror: ${e.message}`));
  p.on('dialog',d=>{L(`[${tag}] dialog: ${d.message()}`);d.dismiss()});
  p.on('requestfailed',r=>{const u=new URL(r.url());L(`[${tag}] requestfailed: ${u.host+u.pathname} ${r.failure()?.errorText}`)});
  p.on('response',r=>{const u=new URL(r.url());if(r.status()>=300||u.host!=='localhost:8090')L(`[${tag}] response: ${u.host+u.pathname} ${r.status()}`)});
}
async function snap(p,n,tag){
  await p.screenshot({path:`${EV}/step-${n}${tag||''}.png`,fullPage:true});
  const t=await p.evaluate(()=>({time:new Date().toString(),text:document.body.innerText,sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,ls:JSON.stringify(Object.fromEntries(Object.entries(localStorage))).slice(0,500)})).catch(e=>({err:e.message}));
  L(`--- snapshot step ${n}${tag||''}\n`+JSON.stringify(t,null,1));
}
// ===== SETUP: previous visit online
let c=await chromium.launchPersistentContext(PROF,opts());
let p=c.pages()[0]||await c.newPage(); attach(p,'setup1');
await p.goto(APP); await p.waitForTimeout(1500);
await p.fill('input','Львів'); await p.keyboard.press('Enter'); await p.waitForTimeout(3000);
await p.click('a:has-text("Львів")'); await p.waitForTimeout(4000);
L('SETUP url after open',p.url());
await snap(p,'setup-a');
const star=p.getByRole('button',{name:/Додати в обрані/});
L('star count',await star.count());
await star.first().click(); await p.waitForTimeout(1000);
await snap(p,'setup-b');
await p.reload(); await p.waitForTimeout(3000);
await snap(p,'setup-c');
await c.close();
// corrupt
c=await chromium.launchPersistentContext(PROF,opts());
p=c.pages()[0]||await c.newPage(); attach(p,'setup2');
await p.goto(APP); await p.waitForTimeout(2500);
const res=await p.evaluate(async()=>{
  const out={ls:[],idb:[]};
  for(const k of Object.keys(localStorage)){localStorage.setItem(k,'{not json');out.ls.push(k)}
  const dbs=await indexedDB.databases();
  for(const d of dbs){
    await new Promise((ok,ko)=>{
      const rq=indexedDB.open(d.name);
      rq.onerror=()=>ko(rq.error);
      rq.onsuccess=()=>{
        const db=rq.result; const names=[...db.objectStoreNames];
        if(!names.length){db.close();return ok()}
        const tx=db.transaction(names,'readwrite');
        for(const n of names){
          const st=tx.objectStore(n);
          const cur=st.openCursor();
          cur.onsuccess=()=>{const cc=cur.result;if(cc){ if(st.keyPath!==null){/* inline key: keep key by writing object? */}
            st.put('{not json', st.keyPath===null?cc.key:undefined); out.idb.push(d.name+'/'+n+'/'+String(cc.key)); cc.continue()}};
        }
        tx.oncomplete=()=>{db.close();ok()}; tx.onerror=()=>ko(tx.error);
      };
    }).catch(e=>out.idb.push('ERR '+d.name+' '+e));
  }
  out.dbs=dbs.map(d=>d.name);
  out.after={ls:Object.fromEntries(Object.entries(localStorage))};
  return out;
}).catch(e=>({err:e.message}));
L('CORRUPT result',JSON.stringify(res));
await p.goto('about:blank');
await c.close();
// ===== STEP 1
c=await chromium.launchPersistentContext(PROF,opts({offline:true}));
p=c.pages()[0]||await c.newPage(); attach(p,'s1');
let nav='ok'; await p.goto(APP,{timeout:30000}).catch(e=>{nav=e.message.split('\n')[0]});
L('STEP1 goto result:',nav); await p.waitForTimeout(3000);
await snap(p,1);
// ===== STEP 2
const fav=p.locator('a:has-text("Львів"), button:has-text("Львів")');
L('STEP2 Львів candidates:',await fav.count());
if(await fav.count()){ await fav.first().click().catch(e=>L('click err',e.message)); await p.waitForTimeout(4000); }
L('STEP2 url',p.url());
await snap(p,2);
// ===== STEP 3
await c.setOffline(false);
let rl='ok'; await p.reload({timeout:30000}).catch(e=>{rl=e.message.split('\n')[0]});
L('STEP3 reload:',rl); await p.waitForTimeout(4000);
await snap(p,3);
// ===== STEP 4
const inp=p.locator('input').first();
L('STEP4 input count',await p.locator('input').count());
await inp.fill('Київ').catch(e=>L('fill err',e.message)); await p.keyboard.press('Enter'); await p.waitForTimeout(3000);
await snap(p,4,'-results');
const kyiv=p.locator('a:has-text("Київ")');
L('STEP4 Київ links',await kyiv.count());
if(await kyiv.count()){await kyiv.first().click(); await p.waitForTimeout(4000);}
await snap(p,4,'-opened');
const st2=p.getByRole('button',{name:/Додати в обрані/});
L('STEP4 star count',await st2.count());
if(await st2.count()){await st2.first().click(); await p.waitForTimeout(1500);}
await snap(p,4);
// ===== STEP 5
rl='ok'; await p.reload({timeout:30000}).catch(e=>{rl=e.message.split('\n')[0]}); await p.waitForTimeout(4000);
L('STEP5 reload:',rl);
await snap(p,5);
await p.goto(APP); await p.waitForTimeout(3000);
await snap(p,5,'-home');
await c.close();
fs.writeFileSync(`${D}/evidence/TC-016/log.txt`,log.join('\n'));
