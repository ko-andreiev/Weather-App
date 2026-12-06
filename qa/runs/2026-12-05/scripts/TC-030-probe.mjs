import { chromium } from '@playwright/test';
const b = await chromium.launch();
const c = await b.newContext({viewport:{width:1280,height:800},timezoneId:'Europe/Kyiv',locale:'uk-UA',permissions:['geolocation'],geolocation:{latitude:50.4501,longitude:30.5234}});
const p = await c.newPage();
p.on('request',r=>{const u=new URL(r.url());if(!u.pathname.endsWith('.js'))console.log('REQ',u.host+u.pathname)});
await p.goto('http://localhost:8090');
await p.waitForTimeout(4000);
console.log(await p.evaluate(()=>document.body.innerText));
await b.close();
