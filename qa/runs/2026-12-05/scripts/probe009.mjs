import { chromium } from '@playwright/test';
const b = await chromium.launch(); const c = await b.newContext({viewport:{width:1280,height:800},timezoneId:'Europe/Kyiv',locale:'uk-UA'});
const p = await c.newPage(); await p.goto('http://localhost:8090'); await p.waitForTimeout(2000);
console.log(await p.evaluate(()=>[...document.querySelectorAll('button,a,input,[role=button]')].map(e=>e.tagName+'|'+(e.innerText||'')+'|'+(e.getAttribute('aria-label')||'')+'|'+(e.placeholder||'')).join('\n')));
console.log(await p.evaluate(()=>document.body.innerText));
await b.close();
