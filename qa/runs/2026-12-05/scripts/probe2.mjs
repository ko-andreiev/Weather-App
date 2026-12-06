import { chromium } from '@playwright/test';
const b = await chromium.launch(); const p = await (await b.newContext({locale:'uk-UA'})).newPage();
await p.goto('http://localhost:8090'); await p.locator('input').first().fill('Львів'); await p.waitForTimeout(2500);
console.log(await p.evaluate(()=>[...document.querySelectorAll('button,a,[role],li,input')].map(e=>e.tagName+'|'+e.getAttribute('role')+'|'+e.getAttribute('aria-label')+'|'+e.innerText?.slice(0,60).replace(/\n/g,'/')).join('\n')));
await b.close();
