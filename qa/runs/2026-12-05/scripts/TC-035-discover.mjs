import { chromium } from '@playwright/test';
const b = await chromium.launch();
const ctx = await b.newContext({viewport:{width:1280,height:800},locale:'uk-UA',timezoneId:'Europe/Kyiv',permissions:['geolocation'],geolocation:{latitude:50.4501,longitude:30.5234}});
const p = await ctx.newPage();
p.on('request', r=>{const u=new URL(r.url()); if(u.host!=='localhost:8090') console.log('REQ',u.host+u.pathname, u.search.slice(0,120));});
await p.goto('http://localhost:8090'); await p.waitForTimeout(5000);
console.log((await p.evaluate(()=>document.body.innerText)).slice(0,500));
await b.close();
