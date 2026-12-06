import { chromium } from '@playwright/test';
const b = await chromium.launch();
const p = await (await b.newContext({viewport:{width:1280,height:800},locale:'uk-UA',timezoneId:'Europe/Kyiv'})).newPage();
await p.goto('http://localhost:8090'); await p.waitForTimeout(1500);
console.log(await p.evaluate(()=>[...document.querySelectorAll('button,a,input,[role=button],form')].map(e=>e.tagName+'|'+(e.type||'')+'|'+(e.innerText||'').trim()+'|'+(e.getAttribute('aria-label')||'')+'|'+(e.placeholder||'')).join('\n')));
await b.close();
