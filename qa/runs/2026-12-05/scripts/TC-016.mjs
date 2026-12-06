import { chromium } from '@playwright/test';
import fs from 'fs';
const D='runs/2026-12-05', EV=D+'/evidence/TC-016', PROF=D+'/profiles/TC-016';
fs.rmSync(PROF,{recursive:true,force:true}); fs.mkdirSync(EV,{recursive:true});
const URL='http://localhost:8090';
const opts={headless:true,viewport:{width:1280,height:800},locale:'uk-UA',timezoneId:'Europe/Kyiv'};
const log=[];
const L=(...a)=>{const s=a.join(' ');console.log(s);log.push(s)};
async function attach(p,tag){
  p.on('console',m=>{if(['error','warning'].includes(m.type()))L(`[${tag}] console.${m.type()}: ${m.text().slice(0,300)}`)});
  p.on('pageerror',e=>L(`[${tag}] pageerror: ${e.message.slice(0,300)}`));
  p.on('dialog',d=>{L(`[${tag}] dialog: ${d.message()}`);d.dismiss()});
  p.on('requestfailed',r=>L(`[${tag}] requestfailed: ${r.url().slice(0,120)} ${r.failure()?.errorText}`));
  p.on('response',r=>{if(r.status()>=300)L(`[${tag}] resp ${r.status()} ${r.url().slice(0,120)}`)});
}
async function snap(p,n,ctx){
  await p.waitForTimeout(1500);
  await p.screenshot({path:`${EV}/step-${n}.png`,fullPage:true});
  const t=await p.evaluate(()=>({time:new Date().toString(),text:document.body.innerText,sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,url:location.href}));
  L(`--- SNAP ${n}\nurl: ${t.url}\ndevice time: ${t.time}\nscrollWidth/clientWidth: ${t.sw}/${t.cw}\ntext:\n${t.text}\n---`);
}
// ===== Setup: previous visit (online)
let c=await chromium.launchPersistentContext(PROF,opts);
let p=c.pages()[0]||await c.newPage(); await attach(p,'setup');
await p.goto(URL); await p.waitForTimeout(1500);
await p.locator('input').first().fill('Львів'); await p.waitForTimeout(2500);
await p.getByRole('link',{name:/Львів/}).first().click(); await p.waitForTimeout(4000);
L('setup buttons:',await p.evaluate(()=>[...document.querySelectorAll('button')].map(b=>b.innerText+'|'+b.getAttribute('aria-label')+'|'+b.title).join(' ;; ')));
await snap(p,'setup-weather');
const fav=p.getByRole('button',{name:/Додати в обрані/}).first();
await fav.click(); await p.waitForTimeout(1500);
await snap(p,'setup-fav');
// let service worker settle
await p.waitForTimeout(3000);
L('SW:',await p.evaluate(async()=>{const r=await navigator.serviceWorker?.getRegistrations();return r?r.length+' regs, active='+r.map(x=>!!x.active):'no sw'}));
await c.close();
// ===== Corrupt data
c=await chromium.launchPersistentContext(PROF,opts);
p=c.pages()[0]||await c.newPage();
await p.goto(URL); await p.waitForTimeout(2000);
const info=await p.evaluate(async()=>{
  const out={ls:[],idb:[]};
  for(const k of Object.keys(localStorage)){out.ls.push(k);localStorage.setItem(k,'{not json');}
  const dbs=(await indexedDB.databases?.())||[];
  for(const d of dbs){
    const db=await new Promise((res,rej)=>{const r=indexedDB.open(d.name);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
    for(const sn of [...db.objectStoreNames]){
      await new Promise((res,rej)=>{
        const tx=db.transaction(sn,'readwrite');const st=tx.objectStore(sn);
        const rq=st.openCursor();
        rq.onsuccess=()=>{const cur=rq.result;if(cur){ if(st.keyPath!==null){ /* inline key: can't change value to string */ cur.update('{not json'); } else cur.update('{not json'); cur.continue();}};
        tx.oncomplete=res;tx.onerror=()=>rej(tx.error);tx.onabort=()=>rej(tx.error);
      }).catch(e=>out.idb.push('ERR '+d.name+'/'+sn+': '+e));
      out.idb.push(d.name+'/'+sn);
    }
    db.close();
  }
  return out;
});
L('corrupted:',JSON.stringify(info));
L('LS after:',await p.evaluate(()=>JSON.stringify(Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)])))));
await c.close();
// ===== Test
c=await chromium.launchPersistentContext(PROF,{...opts,offline:true});
p=c.pages()[0]||await c.newPage(); await attach(p,'t');
// Step 1
let r='';try{await p.goto(URL,{timeout:20000});}catch(e){L('step1 goto error:',e.message.split('\n')[0])}
await snap(p,1);
// Step 2
const fl=p.getByRole('link',{name:/Львів/}).first();
if(await fl.count()){L('step2: Львів link found in favorites; clicking');await fl.click().catch(e=>L('click err',e.message.split('\n')[0]));}
else L('step2: no Львів in page; nothing to open');
await snap(p,2);
// Step 3
await c.setOffline(false);
try{await p.reload({timeout:30000});}catch(e){L('step3 reload error:',e.message.split('\n')[0])}
await p.waitForTimeout(3000);
await snap(p,3);
// Step 4
try{
await p.locator('input').first().fill('Київ'); await p.waitForTimeout(3000);
await snap(p,'4a-search');
await p.getByRole('link',{name:/Київ/}).first().click(); await p.waitForTimeout(4000);
await snap(p,'4b-city');
L('buttons:',await p.evaluate(()=>[...document.querySelectorAll('button')].map(b=>b.innerText+'|'+b.getAttribute('aria-label')).join(' ;; ')));
await p.getByRole('button',{name:/Додати в обрані/}).first().click(); await p.waitForTimeout(1500);
}catch(e){L('step4 error:',e.message.split('\n')[0])}
await snap(p,4);
// Step 5
try{await p.reload({timeout:30000});}catch(e){L('step5 reload error:',e.message.split('\n')[0])}
await p.waitForTimeout(3000);
await snap(p,5);
L('LS final:',await p.evaluate(()=>JSON.stringify(Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k).slice(0,200)])))));
await c.close();
fs.writeFileSync(D+'/output/TC-016.log',log.join('\n'));
