import { chromium } from '@playwright/test';
const b=await chromium.launch({headless:true});
const c=await b.newContext({viewport:{width:375,height:812},isMobile:true,hasTouch:true,deviceScaleFactor:3,timezoneId:'Europe/Kyiv',locale:'uk-UA'});
const p=await c.newPage();
await p.goto('http://localhost:8090');await p.waitForTimeout(1500);
for(const q of ['Tokyo','Харків','Llanfairpwllgwyngyll']){
 const i=p.getByLabel('Назва міста');await i.fill('');await i.fill(q);await p.waitForTimeout(2500);
 console.log(q,'\n',await p.evaluate(()=>document.body.innerText));
 console.log(await p.evaluate(()=>[...document.querySelectorAll('a,button')].map(e=>e.tagName+':'+(e.innerText||e.getAttribute('aria-label')).replace(/\s+/g,' ')).join('\n')));
}
await b.close();
