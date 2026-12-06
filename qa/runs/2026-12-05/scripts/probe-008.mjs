import { chromium } from '@playwright/test';
const b = await chromium.launch();
const c = await b.newContext({viewport:{width:1280,height:800},timezoneId:'Europe/Kyiv',locale:'uk-UA'});
const p = await c.newPage();
await p.goto('http://localhost:8090');
await p.waitForTimeout(2000);
console.log(await p.evaluate(()=>document.body.innerText));
console.log(await p.evaluate(()=>[...document.querySelectorAll('button,a,input,[role=button]')].map(e=>e.tagName+'|'+(e.innerText||e.placeholder||e.getAttribute('aria-label')||'')+'|'+(e.getAttribute('aria-label')||'')).join('\n')));
await b.close();
