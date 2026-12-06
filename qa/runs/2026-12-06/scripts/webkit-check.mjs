import { webkit } from '@playwright/test';
const b = await webkit.launch();
const c = await b.newContext({ viewport:{width:375,height:812}, isMobile:true, hasTouch:true, deviceScaleFactor:3 });
const p = await c.newPage();
const r = await p.goto('http://localhost:8090');
console.log('status', r.status(), 'title', await p.title(), 'ua', await p.evaluate(()=>navigator.userAgent));
await b.close();
