import { chromium } from '@playwright/test';
const b = await chromium.launch();
const c = await b.newContext({viewport:{width:1280,height:800},locale:'uk-UA',timezoneId:'Europe/Kyiv'});
const p = await c.newPage();
await p.goto('http://localhost:8090');
await p.waitForTimeout(2000);
console.log(await p.evaluate(()=>[...document.querySelectorAll('input,button,a,[role=button]')].map(e=>e.tagName+'|'+(e.placeholder||'')+'|'+(e.getAttribute('aria-label')||'')+'|'+e.innerText).join('\n')));
console.log(await p.evaluate(()=>document.body.innerText));
await b.close();
