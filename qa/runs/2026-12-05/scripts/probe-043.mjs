import { chromium } from '@playwright/test';
const b = await chromium.launch();
const p = await (await b.newContext({viewport:{width:1280,height:800},locale:'uk-UA',timezoneId:'Europe/Kyiv'})).newPage();
await p.goto('http://localhost:8090');
await p.locator('input').fill('Київ'); await p.waitForTimeout(2500);
console.log(await p.evaluate(()=>{const e=[...document.querySelectorAll('*')].find(x=>x.children.length===0&&x.textContent.trim()==='Миколаївська область, Україна');let s='';let n=e;for(let i=0;i<5&&n;i++){s+=n.tagName+'['+n.getAttribute('role')+'|'+n.getAttribute('tabindex')+'|'+n.className+'] < ';n=n.parentElement}return s}));
await b.close();
