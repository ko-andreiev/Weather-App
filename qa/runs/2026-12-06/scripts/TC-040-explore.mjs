import { webkit, devices } from '@playwright/test';
const b = await webkit.launch();
const ctx = await b.newContext({viewport:{width:375,height:812},isMobile:true,hasTouch:true,deviceScaleFactor:3,timezoneId:'Europe/Kyiv',locale:'uk-UA'});
const p = await ctx.newPage();
p.on('request', r=>console.log('REQ', new URL(r.url()).host+new URL(r.url()).pathname));
await p.goto('http://localhost:8090'); await p.waitForTimeout(2000);
console.log(await p.evaluate(()=>document.body.innerText));
console.log(await p.evaluate(()=>[...document.querySelectorAll('button,a,input,[role=button]')].map(e=>e.tagName+'|'+(e.innerText||e.ariaLabel||e.placeholder||e.title))));
await b.close();
