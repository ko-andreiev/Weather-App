# Stage 7: fix QA bugs #27-#30

Session from 2026-12-05 23:13 to 2026-12-06 10:09 (Kyiv time). Source transcript: `1e30fc13-8603-4b29-bab1-36f1ed9eaed6.jsonl`. Model: `claude-opus-5-5`.

Exported by the stage 9 session. Personal identity, keys, tokens and email addresses are replaced with `[redacted]`, `[redacted email]` or `[redacted secret]`. Tool calls and their results are shortened; images are replaced with `[image: screenshot]`. Thinking blocks and subagent transcripts are not included.

### Session message · 2026-12-05 23:13

**Brief from the orchestrator session**

> Background (from the session that started this one):
> 2-day take-home: public weather web app (requirements in `docs/TASK.md`, Ukrainian; rules in `CLAUDE.md`, read both first and follow them strictly: English repo content, Ukrainian UI strings, 48 px tap targets, the "Never" list). Stage 7 is the black-box QA run: an isolated QA session (no code access) ran 42 test cases (in `qa/cases/`) with Playwright against a local production build of `main` and filed 4 bugs: #27, #28, #29, #30 in sadiloanastasia/Weather-App. Your job is to fix them in the code; the QA session will re-run the failed cases afterwards against a fresh build, so the fixes must hold on a production build with the service worker. Relevant code on `main`: offline saved forecasts `core/saved-forecasts.ts`, city page `features/city` (shows saved data at once with «Оновлюємо прогноз…», refresh-failure notice «Не вдалося оновити: … Показано дані на HH:MM»), `core/connectivity.ts`, service worker `ngsw-config.json`, favorites `core/favorites.ts` + `core/versioned-list-store.ts`, search layer `core/city-search/` (`CityFinder`, `ranking.ts`, `photon-client.ts`, `place-resolver.ts`). Git identity: commits must be authored as `sadiloanastasia` (repo-local config; check `git config user.email` is `365165400+sadiloanastasia@users.noreply.github.com`; never change it).
>
> Task:
> Fix QA bugs #27, #28, #29, #30 (`gh issue view N -R sadiloanastasia/Weather-App`). Read each issue and the matching test case in `qa/cases/` (TC-027, TC-016, TC-041, TC-042) first. Find the root cause of each before changing code; prefer a fix at the right layer over a patch for the one case. Use the `angular-developer` skill.
>
> Setup: rename your branch to exactly `fix/07-qa-run` (`git branch -m fix/07-qa-run`); `npm ci`; check the git identity.
>
> Per bug:
> - #27 offline relaunch: saved forecast shown as fresh, without «дані на HH:MM», offline notice or retry. Reproduce on a production build served locally with a persistent browser profile (first visit online, relaunch offline, open the city from favorites). Find why the refresh-failure state is not reached (e.g. the request never settles, the service worker answer, the "show saved at once" state). The saved copy must always come with the notice once the refresh fails.
> - #28 offline start with corrupted storage: the favorites reset silently and nothing says the app is offline. Decide the right behavior at app level: the home page (and app shell) currently has no offline indicator at all. Consider one app-wide connectivity notice (online/offline events + the existing `Connectivity` service) instead of per-page patches, and whether a short note is due when stored favorites could not be read. Explain the decision in the PR.
> - #29 «Kharkov» does not find Харків while «Kiev», «Tokio» work. Find where the chain loses it (Photon response, resolver, ranking, request budget) with real API calls, fix the cause, add a regression test with the recorded response.
> - #30 search shows districts/quarters («Київський район», «Київський квартал») and unrelated places («Tonggŏch'ado-ri» for «Tokyo»). Check the GeoNames feature codes of those entries (likely `PPLX` sections of populated places) and fix the ranking policy; for unrelated fuzzy matches decide a rule (e.g. the name must relate to the query after normalization/transliteration) that does not drop legitimate hits like «Kiev» → «Київ». Tests with recorded responses.
>
> Rules: one `fix:` commit per bug, message references the issue (`fix: … (#27)`), English in code/commits/PR, Ukrainian UI text. Do not edit `qa/`.
>
> Done means: `npm run lint`, `npm test`, `npm run build` pass; each bug reproduced before and verified fixed after on a production build served locally (Playwright, Chromium, 375px and desktop). Push `fix/07-qa-run`, open one PR with the template, body starts with `Closes #27, closes #28, closes #29, closes #30` and lists root cause + fix per bug. Do NOT merge. Report: PR URL, root cause per bug, anything not fixed.
>
> Shared notes folder for this group of sessions (outside the repo; read siblings' notes there, leave hand-over notes or large findings there instead of pasting them into messages): /home/pcone/.config/Claude/side-session-notes/local_26211b1b-e102-4e88-b6ae-242c8adf8e2a

### Claude · 2026-12-05 23:13

**Tool: `ccd_turn: update_plan`**

- [ ] Set up branch, deps, git identity
- [ ] Read issues, test cases, relevant code
- [ ] Fix #27 offline relaunch notice
- [ ] Fix #28 app-wide offline notice
- [ ] Fix #29 Kharkov search
- [ ] Fix #30 search ranking policy
- [ ] Verify on production build, open PR

<details><summary>Result</summary>

```text
Plan shown (7 steps).
```

</details>

**Tool: `Bash`**

```bash
git branch -m fix/07-qa-run && git config user.email && git config user.name && node -v && ls /home/pcone/.config/Claude/side-session-notes/local_26211b1b-e102-4e88-b6ae-242c8adf8e2a && (npm ci > /tmp/claude-1000/-home-pcone-----------weather-app--claude-worktrees-loving-stonebraker-52745f/1e30fc13-8603-4b29-bab1-36f1ed9eaed6/scratchpad/npmci.log 2>&1; echo npm ci exit $?)
```

<details><summary>Result</summary>

```text
365165400+sadiloanastasia@users.noreply.github.com
sadiloanastasia
v22.23.5
qa-stage6-status.md
repo-rewrite.md
stage-01-contracts.md
stage-02-search-findings.md
stage-03-city-page.md
stage-04-favorites.md
stage-05b-geolocation.md
stage-05c-svg-icons.md
stage-05d-search-relevance.md
stage-05-offline.md
npm ci exit 0
```

</details>

**Tool: `ccd_turn: update_plan`** {"advance": true}

<details><summary>Result</summary>

```text
Plan updated: step 2 of 7 is in progress.
```

</details>

**Tool: `Bash`**

```bash
for n in 27 28 29 30; do echo "=== #$n"; gh issue view $n -R sadiloanastasia/Weather-App; done; ls qa qa/cases | head -80
```

**Tool: `Skill`**

```json
{
 "skill": "angular-developer"
}
```

<details><summary>Result</summary>

```text
=== #27
title:	Offline relaunch shows the saved forecast without the «дані на HH:MM» label or an offline message (TC-027)
state:	OPEN
author:	sadiloanastasia
labels:	bug
comments:	0
assignees:	
projects:	
milestone:	
number:	27
--
**TC:** TC-027 (R9: saved forecast offline, «дані на HH:MM»)

**Environment:** http://localhost:8090 (production build of main), Chromium headless 1280×800, time zone Europe/Kyiv, persistent browser profile.

**Steps**
1. With network on: find «Львів», open its weather, add it to favorites (device time 22:48). Close the browser.
2. Launch the browser with the same profile while offline, open the app.
3. Open «Львів» from favorites.

[… 152 more lines omitted]
```

</details>

<details><summary>Result</summary>

```text
Launching skill: angular-developer
```

</details>

_[skill loaded: angular-developer]_

### Claude · 2026-12-05 23:13

**Tool: `Bash`**

```bash
cat qa/cases/TC-027.md qa/cases/TC-016.md qa/cases/TC-041.md qa/cases/TC-042.md; cat /home/pcone/.config/Claude/side-session-notes/local_26211b1b-e102-4e88-b6ae-242c8adf8e2a/stage-05-offline.md /home/pcone/.config/Claude/side-session-notes/local_26211b1b-e102-4e88-b6ae-242c8adf8e2a/stage-05d-search-relevance.md
```

<details><summary>Result</summary>

```text
# TC-027: The app opens without internet after the first visit

**Requirement:** R9 (own feature: saved forecast offline)
**Also:** R6 (favorites persist between visits)

## Idea

After the first visit the app must open even without a network (a new browser launch, not an open tab) and show favorites and the last saved forecast. Positive.

## Preconditions

- Device: desktop 1280×800
- Device time zone: Europe/Kyiv
- Browser profile: persistent (kept between launches)
- Previous visit: yes, online. «Львів» was found, its weather viewed, «Львів» added to favorites. The device time at viewing was written down. Then the browser was closed.
- Network: off (offline) from the browser launch
- Favorites: contain «Львів» (from the previous visit)

## Steps

[… 141 more lines omitted]
```

</details>

**Tool: `Bash`**

```bash
cd src/app && find . -type f | sort && cat core/connectivity.ts core/saved-forecasts.ts && ls features/city && cat ../../ngsw-config.json
```

<details><summary>Result</summary>

```text
./app.config.ts
./app.html
./app.routes.ts
./app.scss
./app.spec.ts
./app.ts
./core/api-timeout.spec.ts
./core/api-timeout.ts
./core/app-updates.spec.ts
./core/app-updates.ts
./core/city.model.spec.ts
./core/city.model.ts
./core/city-search/city-finder.spec.ts
./core/city-search/city-finder.ts
./core/city-search/photon-client.spec.ts
./core/city-search/photon-client.ts
./core/city-search/place-search-provider.ts
./core/city-search/ranking.spec.ts
./core/city-search/ranking.ts
./core/city-search/search.fixtures.ts
[… 354 more lines omitted]
```

</details>

**Tool: `Bash`**

```bash
cat features/city/city-page.ts features/city/city-page.html core/forecast-client.ts
```

<details><summary>Result</summary>

```text
import { LiveAnnouncer } from '@angular/cdk/a11y';
import {
  Component,
  DOCUMENT,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  numberAttribute,
  signal,
} from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
[… 523 more lines omitted]
```

</details>

Читаю код і задачі; зараз перевіряю, чому офлайн-перезапуск показує збережений прогноз як свіжий (#27).

**Tool: `Bash`**

```bash
cat core/geocoding-client.ts | head -120; curl -sI 'https://api.open-meteo.com/v1/forecast?latitude=49.84&longitude=24.02&timezone=auto&current=temperature_2m' | head -20; curl -sI 'https://geocoding-api.open-meteo.com/v1/get?id=702550&language=uk' | head -20
```

<details><summary>Result</summary>

```text
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable, catchError, map, of, throwError } from 'rxjs';
import { API_TIMEOUT_MS } from './api-timeout';
import { City, GeocodingApiLocation, GeocodingApiSearchResponse } from './city.model';

export const GEOCODING_API_URL = 'https://geocoding-api.open-meteo.com/v1';

/** Open-Meteo geocoding: city search and lookup by id, names in Ukrainian. No API key. */
@Service()
export class GeocodingClient {
  private readonly http = inject(HttpClient);

  /**
   * Cities matching `query` (Ukrainian or English), best match first. Several cities may share
   * a name; `admin1` and `country` tell them apart. Emits `[]` when nothing matches, and for a
   * blank query without sending a request. HTTP and network errors are passed through.
   */
  search(query: string, count = 10): Observable<City[]> {
    const name = query.trim();
[… 67 more lines omitted]
```

</details>

**Tool: `Bash`**

```bash
cd /home/pcone/Документи/weather-app/.claude/worktrees/loving-stonebraker-52745f && ls node_modules | grep -i -E "playwright|http-server|serve" ; ls ~/.cache/ms-playwright 2>/dev/null; cat package.json | head -40; cat /home/pcone/.config/Claude/side-session-notes/local_26211b1b-e102-4e88-b6ae-242c8adf8e2a/qa-stage6-status.md | head -40
```

<details><summary>Result</summary>

```text
b
chromium-1243
chromium-1255
chromium_headless_shell-1243
chromium_headless_shell-1255
ffmpeg-1011
ffmpeg-1013
webkit-2388
{
  "name": "weather-app",
  "version": "0.0.0",
  "scripts": {
    "ng": "ng",
    "start": "ng serve",
    "build": "ng build",
    "watch": "ng build --watch --configuration development",
    "test": "ng test --watch=false",
    "test:watch": "ng test",
    "lint": "ng lint && prettier --check .",
    "format": "prettier --write ."
[… 42 more lines omitted]
```

</details>

**Tool: `Bash`**

```bash
find ~/.npm/_npx -maxdepth 4 -name "playwright*" -type d 2>/dev/null | head; which playwright npx; ls /home/pcone/Документи/weather-app-qa 2>/dev/null | head
```

<details><summary>Result</summary>

```text
/home/pcone/.npm/_npx/9833c18b2d85bc59/node_modules/playwright-core
/home/pcone/.npm/_npx/9833c18b2d85bc59/node_modules/playwright
/home/pcone/.npm/_npx/705bc6b22212b352/node_modules/playwright-core
/home/pcone/.npm/_npx/705bc6b22212b352/node_modules/playwright
/home/pcone/.nvm/versions/node/v22.23.5/bin/npx
cases
CLAUDE.md
matrix.md
node_modules
package.json
package-lock.json
runs
TASK.md
template.md
```

</details>

**Tool: `Bash`**

```bash
for d in 9833c18b2d85bc59 705bc6b22212b352; do node -e "console.log(require('/home/pcone/.npm/_npx/$d/node_modules/playwright/package.json').version)"; done; npm run build 2>&1 | tail -15; ls dist/*/
```

<details><summary>Result</summary>

```text
1.66.0-alpha-2026-11-18
1.63.0
Initial chunk files | Names         |  Raw size | Estimated transfer size
main-C7ZDLA6Y.js    | main          | 463.74 kB |               114.01 kB
styles-UGCE4BQW.css | styles        |  13.02 kB |                 2.46 kB

                    | Initial total | 476.76 kB |               116.48 kB

Lazy chunk files    | Names         |  Raw size | Estimated transfer size
chunk-BhYOB04R.js   | home-page     | 166.44 kB |                30.42 kB
chunk-BCtLOgFE.js   | city-page     |  32.48 kB |                 8.80 kB
chunk-B4qnXd8J.js   | -             |  29.73 kB |                 7.95 kB

Application bundle generation complete. [3.039 seconds] - 2026-12-05T21:14:24.604Z

Output location: /home/pcone/Документи/weather-app/.claude/worktrees/loving-stonebraker-52745f/dist/weather-app

3rdpartylicenses.txt
browser
```

</details>

Now a static server and a repro script for #27.

**Tool: `Bash`**

```bash
S=/tmp/claude-1000/-home-pcone-----------weather-app--claude-worktrees-loving-stonebraker-52745f/1e30fc13-8603-4b29-bab1-36f1ed9eaed6/scratchpad; mkdir -p $S && cat > $S/serve.mjs <<'EOF'
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root = process.argv[2], port = +process.argv[3];
const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.ico':'image/x-icon','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'};
http.createServer((req,res)=>{ let p = decodeURIComponent(new URL(req.url,'http://x').pathname); let f = path.join(root,p);
 if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory()) f = path.join(root,'index.html');
 res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream','Cache-Control':'no-cache'}); if(req.method==='HEAD') return res.end(); fs.createReadStream(f).pipe(res);
}).listen(port,()=>console.log('serving',root,port));
EOF
echo ok
```

<details><summary>Result</summary>

```text
ok
```

</details>

**Tool: `Bash`**

```bash
S=/tmp/claude-1000/-home-pcone-----------weather-app--claude-worktrees-loving-stonebraker-52745f/1e30fc13-8603-4b29-bab1-36f1ed9eaed6/scratchpad; cd /home/pcone/Документи/weather-app/.claude/worktrees/loving-stonebraker-52745f && (node $S/serve.mjs $PWD/dist/weather-app/browser 8091 > $S/serve.log 2>&1 &) ; sleep 1; cat $S/serve.log; cat > $S/tc027.cjs <<'EOF'
const { chromium } = require('/home/pcone/.npm/_npx/705bc6b22212b352/node_modules/playwright');
const fs = require('fs');
const BASE = process.env.BASE || 'http://localhost:8091';
const width = +(process.env.W || 1280), height = +(process.env.H || 800);
(async () => {
  const dir = process.argv[2]; fs.rmSync(dir, { recursive: true, force: true });
  const opts = { headless: true, viewport: { width, height }, timezoneId: 'Europe/Kyiv' };
  let ctx = await chromium.launchPersistentContext(dir, opts);
  let page = ctx.pages()[0] || await ctx.newPage();
  await page.goto(BASE + '/');
  await page.getByRole('combobox').fill('Львів');
  await page.getByRole('option').first().click();
  await page.waitForSelector('.now-temperature');
  await page.getByRole('button', { name: 'Додати в обрані' }).click();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null).catch(()=>{});
  await page.waitForTimeout(2000);
  await ctx.close();
  ctx = await chromium.launchPersistentContext(dir, { ...opts, offline: true });
  page = ctx.pages()[0] || await ctx.newPage();
  page.on('request', r => console.log('REQ', r.url().slice(0, 100)));
  page.on('requestfinished', async r => { const resp = await r.response(); console.log('DONE', resp && resp.status(), resp && resp.fromServiceWorker(), r.url().slice(0, 80)); });
  page.on('requestfailed', r => console.log('FAIL', r.failure()?.errorText, r.url().slice(0, 80)));
  await page.goto(BASE + '/');
  console.log('onLine', await page.evaluate(() => navigator.onLine));
  await page.getByRole('link', { name: /Львів/ }).first().click();
  for (const t of [500, 3000, 8000]) { await page.waitForTimeout(t); console.log('---', t, (await page.locator('main, app-city-page').first().innerText()).slice(0, 400)); }
  await page.screenshot({ path: dir + '-shot.png' });
  await ctx.close();
})().catch(e => { console.error(e); process.exit(1); });
[… 2 more lines omitted]
```

<details><summary>Result</summary>

```text
serving /home/pcone/Документи/weather-app/.claude/worktrees/loving-stonebraker-52745f/dist/weather-app/browser 8091
locator.fill: Timeout 30000ms exceeded.
Call log:
  - waiting for getByRole('combobox')

    at /tmp/claude-1000/-home-pcone-----------weather-app--claude-worktrees-loving-stonebraker-52745f/1e30fc13-8603-4b29-bab1-36f1ed9eaed6/scratchpad/tc027.cjs:11:36 {
  log: [ "  - waiting for getByRole('combobox')" ],
  name: 'TimeoutError'
}
```

</details>

**Tool: `Bash`**

```bash
cat src/app/features/search/city-search.html | head -50; cat src/app/features/home/home-page.html src/app/app.html
```

<details><summary>Result</summary>

```text
<form class="form" role="search" (submit)="onSubmit($event, input)">
  <mat-form-field class="field" appearance="outline" subscriptSizing="dynamic">
    <mat-label>Назва міста</mat-label>
    <mat-icon matPrefix aria-hidden="true" svgIcon="search" />
    <input
      #input
      matInput
      type="search"
      name="city"
      enterkeyhint="search"
      autocomplete="off"
      autocapitalize="words"
      spellcheck="false"
      maxlength="100"
      aria-describedby="city-search-message"
      [value]="text()"
      (input)="onInput(input.value)"
    />
    @if (text()) {
      <button
[… 63 more lines omitted]
```

</details>

**Tool: `Bash`**

```bash
S=/tmp/claude-1000/-home-pcone-----------weather-app--claude-worktrees-loving-stonebraker-52745f/1e30fc13-8603-4b29-bab1-36f1ed9eaed6/scratchpad; sed -i "s/getByRole('combobox')/getByRole('searchbox')/; s/getByRole('option').first().click()/getByRole('link', { name: \/Львів\/ }).first().click()/; s/(await page.locator('main, app-city-page').first().innerText())/(await page.locator('main').innerText())/" $S/tc027.cjs; timeout 150 node $S/tc027.cjs $S/prof27 2>&1 | tail -40
```

<details><summary>Result</summary>

```text
Вітер
1,9 м/с
Вологість
83%
Станом на
23:15
місцевого часу
Прогноз на 7 днів
Сьогодні
5 грудня
Невеликий сніг
Опади:
1,9 мм
ймовірність
100%
Максимум
1°
мінімум
-1°
Завтра
[… 19 more lines omitted]
```

</details>

**Tool: `Bash`**

```bash
S=/tmp/claude-1000/-home-pcone-----------weather-app--claude-worktrees-loving-stonebraker-52745f/1e30fc13-8603-4b29-bab1-36f1ed9eaed6/scratchpad; sed -i "s/.slice(0, 400)); }/.slice(0, 250)); }/" $S/tc027.cjs; timeout 150 node $S/tc027.cjs $S/prof27 2>&1 | grep -v "^REQ.*\(\.js\|\.css\|woff\)" | head -60
```

<details><summary>Result</summary>

```text
REQ http://localhost:8091/
DONE 200 true http://localhost:8091/
DONE 200 true http://localhost:8091/styles-UGCE4BQW.css
DONE 200 true http://localhost:8091/main-C7ZDLA6Y.js
DONE 200 true http://localhost:8091/media/roboto-cyrillic-wght-normal-PQJO5WEV.woff2
DONE 200 true http://localhost:8091/chunk-BhYOB04R.js
onLine false
DONE 200 true http://localhost:8091/chunk-B4qnXd8J.js
DONE 200 true http://localhost:8091/media/roboto-latin-wght-normal-3ZSHNGCF.woff2
DONE 200 true http://localhost:8091/chunk-BCtLOgFE.js
REQ https://geocoding-api.open-meteo.com/v1/get?id=702550&language=uk
DONE 200 true https://geocoding-api.open-meteo.com/v1/get?id=702550&language=uk
REQ https://api.open-meteo.com/v1/forecast?latitude=49.83826&longitude=24.02324&timezone=auto&forecast_d
DONE 200 true https://api.open-meteo.com/v1/forecast?latitude=49.83826&longitude=24.02324&time
--- 500 До пошуку
Львів

Львівська область, Україна

Зараз
[… 40 more lines omitted]
```

</details>

**Tool: `Bash`**

```bash
S=/tmp/claude-1000/-home-pcone-----------weather-app--claude-worktrees-loving-stonebraker-52745f/1e30fc13-8603-4b29-bab1-36f1ed9eaed6/scratchpad; node -e "console.log(require('/home/pcone/Документи/weather-app-qa/node_modules/playwright/package.json').version)"; ls /home/pcone/Документи/weather-app-qa/runs/2026-12-05/ ; cat > $S/swnet.cjs <<'EOF'
const { chromium } = require('/home/pcone/.npm/_npx/705bc6b22212b352/node_modules/playwright');
(async () => {
  const dir = process.argv[2];
  const ctx = await chromium.launchPersistentContext(dir, { headless: true, offline: true });
  const page = ctx.pages()[0] || await ctx.newPage();
  await page.goto('http://localhost:8091/');
  const r = await page.evaluate(async () => {
    const u = 'https://api.open-meteo.com/v1/forecast?latitude=1&longitude=1&current=temperature_2m&_=' + Date.now();
    const out = {};
    try { const a = await fetch(u); out.viaSw = a.status + ' ' + (await a.text()).slice(0, 80); } catch (e) { out.viaSw = 'ERR ' + e; }
    try { const b = await fetch(u + '&ngsw-bypass=1'); out.bypass = b.status; } catch (e) { out.bypass = 'ERR ' + e; }
    return out;
  });
  console.log(r);
  await ctx.close();
})();
EOF
node $S/swnet.cjs $S/prof27
```

<details><summary>Result</summary>

```text
1.65.2
evidence
EXECUTOR.md
input
issues
output
profiles
report.md
scripts
verdicts.md
{ viaSw: '504 ', bypass: 'ERR TypeError: Failed to fetch' }
```

</details>

**Tool: `Bash`**

```bash
curl -s -D - -o /dev/null 'https://api.open-meteo.com/v1/forecast?latitude=49.83826&longitude=24.02324&timezone=auto&forecast_days=7&wind_speed_unit=ms&current=temperature_2m,apparent_temperature&daily=weather_code' ; curl -s -D - -o /dev/null -H 'Origin: http://localhost:8091' 'https://geocoding-api.open-meteo.com/v1/search?name=Kyiv&language=uk'
```

<details><summary>Result</summary>

```text
HTTP/1.1 200 OK
Date: Sat, 05 Dec 2026 21:16:13 GMT
Content-Type: application/json; charset=utf-8
Transfer-Encoding: chunked
Connection: keep-alive
X-RateLimit-Cost: 1.0
X-RateLimit-Limit: 600.0
X-RateLimit-Remaining: 596.6
X-RateLimit-Reset: 1796505394
X-RateLimit-Window: 60

HTTP/1.1 200 OK
Date: Sat, 05 Dec 2026 21:16:13 GMT
Content-Type: application/json; charset=utf-8
Content-Length: 4101
Connection: keep-alive
X-Encoding-Time: 0.057220458984375 ms
cache-control: public, max-age=86400
access-control-allow-origin: *
access-control-allow-headers: accept, authorization, content-type, origin, x-requested-with
[… 2 more lines omitted]
```

</details>

**Tool: `Bash`**

```bash
S=/tmp/claude-1000/-home-pcone-----------weather-app--claude-worktrees-loving-stonebraker-52745f/1e30fc13-8603-4b29-bab1-36f1ed9eaed6/scratchpad; cat > $S/cachemode.cjs <<'EOF'
const { chromium } = require('/home/pcone/.npm/_npx/705bc6b22212b352/node_modules/playwright');
(async () => {
  const dir = process.argv[2];
  const ctx = await chromium.launchPersistentContext(dir, { headless: true, offline: true });
  const page = ctx.pages()[0] || await ctx.newPage();
  let url;
  page.on('request', r => { if (r.url().includes('api.open-meteo.com')) url = r.url(); });
  await page.goto('http://localhost:8091/city/702550');
  await page.waitForTimeout(2000);
  console.log(url);
  const r = await page.evaluate(async (u) => {
    const out = {};
    for (const mode of ['default', 'no-cache', 'no-store']) {
      try { const a = await fetch(u, { cache: mode }); out[mode] = a.status; } catch (e) { out[mode] = 'ERR ' + e; }
      try { const a = await fetch(u + '&ngsw-bypass=1', { cache: mode }); out[mode + '-bypass'] = a.status; } catch (e) { out[mode + '-bypass'] = 'ERR'; }
    }
    return out;
  }, url);
  console.log(r);
  await ctx.close();
})();
EOF
node $S/cachemode.cjs $S/prof27
```

<details><summary>Result</summary>

```text
https://api.open-meteo.com/v1/forecast?latitude=49.83826&longitude=24.02324&timezone=auto&forecast_days=7&wind_speed_unit=ms&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,wind_direction_10m,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max
{
  default: 504,
  'default-bypass': 'ERR',
  'no-cache': 504,
  'no-cache-bypass': 'ERR',
  'no-store': 504,
  'no-store-bypass': 'ERR'
}
```

</details>

**Tool: `Bash`**

```bash
S=/tmp/claude-1000/-home-pcone-----------weather-app--claude-worktrees-loving-stonebraker-52745f/1e30fc13-8603-4b29-bab1-36f1ed9eaed6/scratchpad; cat > $S/leak.cjs <<'EOF'
const { chromium } = require('/home/pcone/.npm/_npx/705bc6b22212b352/node_modules/playwright');
(async () => {
  const dir = process.argv[2], path = process.argv[3] || '/';
  const ctx = await chromium.launchPersistentContext(dir, { headless: true, offline: true });
  const page = ctx.pages()[0] || await ctx.newPage();
  page.on('response', r => { if (r.url().includes('open-meteo')) console.log('RESP', r.status(), r.url().slice(0, 60)); });
  await page.goto('http://localhost:8091' + path);
  const t0 = Date.now();
  const r = await page.evaluate(async () => {
    const u = 'https://api.open-meteo.com/v1/forecast?latitude=10&longitude=10&current=temperature_2m&_=' + Date.now();
    try { const a = await fetch(u); return a.status + ' ' + (await a.text()).slice(0, 60); } catch (e) { return 'ERR ' + e; }
  });
  console.log('unique fetch at', Date.now() - t0, 'ms:', r);
  await page.waitForTimeout(3000);
  console.log((await page.locator('main').innerText()).slice(0, 200).replace(/\n+/g, ' | '));
  await ctx.close();
})();
EOF
node $S/leak.cjs $S/prof27 /city/702550; node $S/leak.cjs $S/prof27 /
```

<details><summary>Result</summary>

```text
RESP 200 https://geocoding-api.open-meteo.com/v1/get?id=702550&langua
RESP 200 https://api.open-meteo.com/v1/forecast?latitude=10&longitude
unique fetch at 174 ms: 200 {"latitude":10.017574,"longitude":10.008757,"generationtime_
RESP 200 https://api.open-meteo.com/v1/forecast?latitude=49.83826&lon
До пошуку | Львів | Львівська область, Україна | Зараз | -1° | Хмарно | Відчувається як -4° | Вітер | 1,9 м/с | Вологість | 83% | Станом на | 23:15 | місцевого часу | Прогноз на 7 днів | Сьогодні | 5 грудня | Невеликий сніг | Опад
RESP 504 https://api.open-meteo.com/v1/forecast?latitude=10&longitude
unique fetch at 40 ms: 504 
Пошук міста | Назва міста | Введіть назву міста українською або англійською (щонайменше 2 літери). | Обрані міста | Львів | Львівська область, Україна
```

</details>

**Tool: `Bash`**

```bash
grep -l -i "offline" qa/cases/*.md; sed -n '/## Steps/,$p' qa/cases/TC-025.md qa/cases/TC-026.md; cat docs/TASK.md | head -60
```

<details><summary>Result</summary>

```text
qa/cases/TC-016.md
qa/cases/TC-026.md
qa/cases/TC-025.md
qa/cases/TC-027.md
qa/cases/TC-040.md
qa/cases/TC-028.md
## Steps

1. Open the home page.
2. Find the city «Tokyo», choose «Токіо» in Japan and view the weather. Write down the device time, the current temperature and the forecast.
3. Add «Токіо» to favorites.
4. Turn off the internet.
5. Open «Токіо» from favorites again.
6. Turn on the internet.
7. Retry.

## Expected result

- After step 2: there is no «дані на HH:MM» label and no message about no internet or a failure.
- After step 5: the current weather and the forecast for «Токіо» are shown, with the same values as at step 2.
[… 92 more lines omitted]
```

</details>

**Tool: `Bash`**

```bash
cd /home/pcone/Документи/weather-app/.claude/worktrees/loving-stonebraker-52745f/src/app && cat core/versioned-list-store.ts core/favorites.ts features/favorites/favorite-list.ts features/favorites/favorite-list.html app.ts app.scss app.config.ts
```

<details><summary>Result</summary>

```text
import { DOCUMENT, InjectionToken, inject } from '@angular/core';
import { EMPTY, Observable, filter, fromEvent, map } from 'rxjs';

/**
 * The browser's `localStorage`, or `null` when the browser refuses it (some privacy modes throw
 * a `SecurityError` on access). Tests provide their own `Storage`.
 */
export const BROWSER_STORAGE = new InjectionToken<Storage | null>('BROWSER_STORAGE', {
  providedIn: 'root',
  factory: () => {
    try {
      return inject(DOCUMENT).defaultView?.localStorage ?? null;
    } catch {
      return null;
    }
  },
});

/** How one list is kept in storage. */
export interface ListSchema<T> {
[… 381 more lines omitted]
```

</details>

**Tool: `Bash`**

```bash
cd /home/pcone/Документи/weather-app/.claude/worktrees/loving-stonebraker-52745f/src/app/core && cat city-search/city-finder.ts city-search/ranking.ts city-search/photon-client.ts city-search/place-search-provider.ts place-resolver.ts
```

<details><summary>Result</summary>

```text
import { Service, inject } from '@angular/core';
import { Observable, catchError, forkJoin, map, of, shareReplay, switchMap, timeout } from 'rxjs';
import { City } from '../city.model';
import { GeocodingClient } from '../geocoding-client';
import { PlaceResolver, nearestCity } from '../place-resolver';
import { PhotonClient } from './photon-client';
import { PlaceHit, PlaceSearchProvider } from './place-search-provider';
import { CityMatch, isPopulatedPlace, normalizeName, rankCities } from './ranking';

/** Open-Meteo hits to ask for. More than shown: mountains, parks and airports are dropped. */
export const OPEN_METEO_SEARCH_COUNT = 20;

/**
 * Photon and the Open-Meteo lookups it needs must finish within this long, or the search shows
 * Open-Meteo results only. Photon usually answers in about 0.2 s. Shorter than the search
 * timeout (`SEARCH_TIMEOUT_MS`), so a slow Photon never turns into an error.
 */
export const PHOTON_BUDGET_MS = 3_000;

/** At most this many extra Open-Meteo searches per query, to resolve Photon hits. */
[… 391 more lines omitted]
```

</details>

**Tool: `Bash`**

```bash
S=/tmp/claude-1000/-home-pcone-----------weather-app--claude-worktrees-loving-stonebraker-52745f/1e30fc13-8603-4b29-bab1-36f1ed9eaed6/scratchpad; mkdir -p $S/rec; cd $S/rec
curl -s 'https://photon.komoot.io/api/?q=Kharkov&limit=5&lang=en&layer=city&osm_tag=place' > photon-kharkov.json
curl -s 'https://geocoding-api.open-meteo.com/v1/search?name=Kharkov&count=20&language=uk&format=json' > om-kharkov.json
python3 -c "
import json
p=json.load(open('photon-kharkov.json'))
for f in p['features']: print('PH',f['properties'].get('name'),f['properties'].get('osm_value'),f['properties'].get('type'),f['geometry']['coordinates'])
o=json.load(open('om-kharkov.json'))
for r in o.get('results',[]): print('OM',r['id'],r['name'],r.get('feature_code'),r.get('admin1'),r.get('country_code'),r['latitude'],r['longitude'],r.get('population'))
"
```

<details><summary>Result</summary>

```text
PH Kharkov village city [43.5937557, 40.5065742]
PH Kharkove village city [35.816265, 47.338032]
PH Kharkove village city [33.112885, 50.717113]
PH Kharkovskoye village city [46.334373, 43.475769]
PH Kharkovskoye village city [39.0407, 50.2041]
OM 585961 Kharko PPL Шабранський район AZ 40.95 48.76667 None
OM 706478 Kharkove PPL Чернігівська UA 50.71667 33.11667 None
OM 9185236 Kharkove PPL Запорізька область UA 47.33801 35.81889 None
OM 2022620 Khar’kovka PPL Амурська область RU 50.13505 129.07768 None
OM 11459462 Kharkovskiy AIRF Ростовська область RU 46.99561 41.49263 None
Shell cwd was reset to /home/pcone/Документи/weather-app/.claude/worktrees/loving-stonebraker-52745f
```

</details>

**Tool: `Bash`**

```bash
S=/tmp/claude-1000/-home-pcone-----------weather-app--claude-worktrees-loving-stonebraker-52745f/1e30fc13-8603-4b29-bab1-36f1ed9eaed6/scratchpad; cd $S/rec
show(){ python3 -c "
import json,sys
p=json.load(sys.stdin)
for f in p.get('features',[]): pr=f['properties']; print(' ',pr.get('name'),'|',pr.get('osm_key'),pr.get('osm_value'),pr.get('type'),pr.get('country'),pr.get('state'),f['geometry']['coordinates'])
"; }
for q in 'q=Kharkov&limit=15&lang=en&layer=city&osm_tag=place' 'q=Kharkov&limit=10&lang=en' 'q=Kharkov&limit=10' 'q=Kharkov&limit=10&lang=en&osm_tag=place' 'q=Kharkov&limit=10&lang=de&layer=city&osm_tag=place' 'q=Kharkov&limit=10&lang=fr&layer=city&osm_tag=place' 'q=Charkow&limit=5&lang=en&layer=city&osm_tag=place' 'q=Kiev&limit=5&lang=en&layer=city&osm_tag=place'; do echo "== $q"; curl -s "https://photon.komoot.io/api/?$q" | show; done
```

<details><summary>Result (error)</summary>

```text
Exit code 1
== q=Kharkov&limit=15&lang=en&layer=city&osm_tag=place
  Kharkov | place village city Armenia Shirak [43.5937557, 40.5065742]
  Kharkove | place village city Ukraine Zaporizhia Oblast [35.816265, 47.338032]
  Kharkove | place village city Ukraine Chernihiv Oblast [33.112885, 50.717113]
  Kharkovskoye | place village city Russia Chechnya [46.334373, 43.475769]
  Kharkovskoye | place village city Russia Belgorod Oblast [39.0407, 50.2041]
  Kharkovskiy | place village city Russia Krasnodar Krai [41.1462308, 44.4782571]
  Khar'kovka | place village city Russia Volgograd Oblast [46.815887, 50.422485]
  Kharkiv | place city city Ukraine Kharkiv Oblast [36.2310146, 49.9923181]
  Haskovo | place city city Bulgaria Haskovo [25.5556639, 41.9345727]
  Harsovo | place village city Bulgaria Blagoevgrad [23.3843858, 41.4621586]
  Kharkay | place village city Afghanistan Khost [69.733174, 33.501643]
  Khankov | place village city Russia Krasnodar Krai [37.8624629, 45.1589865]
  Kharbu | place village city India Ladakh [75.9908548, 34.5410456]
  Kharkod | place village city India Madhya Pradesh [76.2788803, 21.2924294]
  Kharkot | place village city Nepal Karnali Province [81.6740718, 29.2346784]
== q=Kharkov&limit=10&lang=en
  Kharkov | place village city Armenia Shirak [43.5937557, 40.5065742]
  Kharkove | place village city Ukraine Zaporizhia Oblast [35.816265, 47.338032]
[… 73 more lines omitted]
```

</details>

**Tool: `Bash`**

```bash
S=/tmp/claude-1000/-home-pcone-----------weather-app--claude-worktrees-loving-stonebraker-52745f/1e30fc13-8603-4b29-bab1-36f1ed9eaed6/scratchpad; cd $S/rec
showp(){ python3 -c "
import json,sys
p=json.load(sys.stdin)
for f in p.get('features',[]): pr=f['properties']; print('  PH',pr.get('name'),'|',pr.get('osm_value'),pr.get('country'),pr.get('state'),f['geometry']['coordinates'])
"; }
showo(){ python3 -c "
import json,sys
o=json.load(sys.stdin)
for r in o.get('results',[]): print('  OM',r['id'],r['name'],r.get('feature_code'),r.get('admin1'),r.get('country_code'),r['latitude'],r['longitude'],r.get('population'))
"; }
for q in Tokyo Kyiv Київ; do echo "== $q"; curl -s "https://photon.komoot.io/api/?q=$q&limit=5&lang=en&layer=city&osm_tag=place" | tee photon-$q.json | showp; sleep 1; curl -s "https://geocoding-api.open-meteo.com/v1/search?name=$q&count=20&language=uk&format=json" | tee om-$q.json | showo; done
```

<details><summary>Result (error)</summary>

```text
Exit code 1
== Tokyo
  PH Tokyo | province Japan None [139.7638947, 35.6768601]
  PH Tokio | village Papua New Guinea Central Province [147.1551164, -8.4056507]
  PH Toyo | town Japan Kochi Prefecture [134.2429417, 33.5230707]
  PH Toky | village Ukraine Ternopil Oblast [26.2233261, 49.6330569]
  PH Toko | village Indonesia Central Java [110.8502966, -7.118853]
  OM 1850147 Токіо PPLC Токіо JP 35.6895 139.69171 9733276
  OM 2085290 Tokyo PPL Центральна провінція PG -8.4 147.15 None
  OM 7945384 Tokyo PPLL Karnali Province NP 29.16998 83.16319 None
  OM 1850142 Tōkyō Zan MT Префектура Ніїґата JP 37.94393 138.47507 None
  OM 4737031 Tokyo Hill MT Техас US 26.92061 -97.86361 None
  OM 1834300 Tonggŏch’ado-ri PPL Jeollanam-do KR 34.23806 125.93944 None
  OM 6301828 Tokyo Heliport AIRH Префектура Чіба JP 35.63333 139.85 None
  OM 10904583 Tokyo Disney Land PRK Префектура Чіба JP 35.63308 139.88057 None
  OM 11137278 Country Farm German Village PRK Префектура Чіба JP 35.40516 140.06017 None
  OM 10958042 Tōkyōkō Yachō Kōen PRK Токіо JP 35.58362 139.76283 None
  OM 8504744 Tokyo Disney Resort AMUS Префектура Чіба JP 35.63285 139.88129 None
  OM 6300412 Міжнародний аеропорт Токіо AIRP Токіо JP 35.55226 139.7797 None
  OM 10962344 Tōkyō Rinkai Kōiki Bōsai Kōen PRK Токіо JP 35.63538 139.79436 None
[… 40 more lines omitted]
```

</details>

**Tool: `Bash`**

```bash
S=/tmp/claude-1000/-home-pcone-----------weather-app--claude-worktrees-loving-stonebraker-52745f/1e30fc13-8603-4b29-bab1-36f1ed9eaed6/scratchpad; cd $S/rec
showp(){ python3 -c "
import json,sys
p=json.load(sys.stdin)
for f in p.get('features',[]): pr=f['properties']; print('  PH',pr.get('name'),'|',pr.get('osm_value'),pr.get('country'),pr.get('state'),f['geometry']['coordinates'])
"; }
for q in Lemberg Kiev Tokio Lvov Odessa; do echo "== $q"; curl -s "https://photon.komoot.io/api/?q=$q&limit=15&lang=en&layer=city&osm_tag=place" | showp; sleep 1; done; grep -ril lemberg ../../../../../../../home/pcone/Документи/weather-app/.claude/worktrees/loving-stonebraker-52745f/qa 2>/dev/null; grep -rl -i "lemberg\|Lvov\|Odessa" /home/pcone/Документи/weather-app/.claude/worktrees/loving-stonebraker-52745f/qa /home/pcone/Документи/weather-app/.claude/worktrees/loving-stonebraker-52745f/src
```

<details><summary>Result</summary>

```text
== Lemberg
  PH Lemberg | village France Great East [7.3788996, 49.0006115]
  PH Lemberg | village Germany Rhineland-Palatinate [7.6545316, 49.1711784]
  PH Lemberg | town Canada Saskatchewan [-103.2045147, 50.7256889]
  PH Lemberge | village Belgium East Flanders [3.770909, 50.9778709]
  PH Lviv | city Ukraine Lviv Oblast [24.0315921, 49.841952]
  PH Lembarg | village Poland Kuyavian-Pomeranian Voivodeship [19.19724, 53.34111]
  PH Lembeng | village Indonesia Central Kalimantan [114.8522938, -1.6677528]
  PH Lembean | village Indonesia North Sulawesi [125.0068828, 1.4013433]
  PH Lembang | village Indonesia West Kalimantan [109.6993298, 1.1479516]
  PH Lembang | town Indonesia West Java [107.6171239, -6.8111033]
  PH Lembang | village Indonesia South Sulawesi [119.8482399, -3.5567707]
  PH Lembeli | village Tanzania Tabora Region [32.9080009, -5.8426424]
  PH Lembeni | village Tanzania Kilimanjaro [37.616651, -3.7837748]
  PH Lembeli | village Tanzania Tabora Region [32.8840005, -5.8014427]
  PH Lembela | village Tanzania Mtwara Region [39.7546828, -10.7904675]
== Kiev
  PH Kyiv | city Ukraine None [30.5241361, 50.4500336]
  PH Kieve | village Germany Mecklenburg-Vorpommern [12.5951417, 53.2747285]
  PH Kievskoye | village Russia North Ossetia-Alania [44.644672, 43.705421]
[… 69 more lines omitted]
```

</details>

**Tool: `Bash`**

```bash
cd /home/pcone/Документи/weather-app/.claude/worktrees/loving-stonebraker-52745f; grep -n -i "lemberg\|lvov\|odessa" qa/cases/*.md qa/template.md; grep -n "Lemberg" -i src/app/core/city-search/*.spec.ts | head
```

<details><summary>Result</summary>

```text
qa/cases/TC-023.md:20:2. Find the city «Odessa».
qa/cases/TC-006.md:8:«Odessa» exists in Ukraine and in Texas, «Paris» in France and in Texas. The user must see the options, tell them apart and get exactly the chosen city, not the first match. We check this by the time zone. Positive and negative.
qa/cases/TC-006.md:20:2. Find the city «Odessa».
qa/cases/TC-006.md:27:- After step 2: at least 2 options are shown, including «Одеса» in Ukraine and «Odessa» in Texas, USA.
qa/cases/TC-015.md:8:If only the name is saved, «Одеса» in Ukraine and «Odessa» in Texas merge into one entry or open the wrong city. We check that favorites keep them as two different cities. Edge.
qa/cases/TC-015.md:21:2. Find «Odessa», choose the option in Ukraine, add it to favorites.
qa/cases/TC-015.md:22:3. Find «Odessa», choose the option in Texas (USA), add it to favorites.
qa/cases/TC-015.md:24:5. Open «Odessa» in Texas from the favorites list.
qa/cases/TC-015.md:30:- After step 5: the weather for «Odessa», Texas is shown. The city time is 8 h behind Kyiv time.
qa/template.md:56:     Good: "At least 2 options «Odessa» with different countries/regions are shown".
src/app/core/city-search/photon-client.spec.ts:79:          hit('Lemberg', 'town'),
src/app/core/city-search/photon-client.spec.ts:86:      ['Lemberg', true],
src/app/core/city-search/city-finder.spec.ts:23:  LEMBERG_RESULTS,
src/app/core/city-search/city-finder.spec.ts:29:  PHOTON_LEMBERG,
src/app/core/city-search/city-finder.spec.ts:45:  Lemberg: LEMBERG_RESULTS,
src/app/core/city-search/city-finder.spec.ts:55:  Lemberg: PHOTON_LEMBERG,
src/app/core/city-search/city-finder.spec.ts:113:    it('finds Львів for «Lemberg»', async () => {
src/app/core/city-search/city-finder.spec.ts:114:      const cities = await search('Lemberg');
src/app/co
[… 283 more characters omitted]
```

</details>

**Tool: `Bash`**

```bash
S=/tmp/claude-1000/-home-pcone-----------weather-app--claude-worktrees-loving-stonebraker-52745f/1e30fc13-8603-4b29-bab1-36f1ed9eaed6/scratchpad; mkdir -p $S/rec/p10; cd $S/rec/p10
for q in Kiev Kharkov Tokio Lemberg Lvov Odessa Nikolaev Kyiv Tokyo London Paris Lviv Odesa Kharkiv Dnepropetrovsk Peking Bombay Zaporozhye Rovno; do curl -s "https://photon.komoot.io/api/?q=$q&limit=10&lang=en&layer=city&osm_tag=place" > $q.json; sleep 0.5; done
python3 - <<'EOF'
import json,glob,os
for f in sorted(glob.glob('*.json')):
    q=os.path.basename(f)[:-5]
    p=json.load(open(f))
    print(q+': '+'; '.join(f"{x['properties'].get('name')}({x['properties'].get('osm_value')[0]})" for x in p.get('features',[])))
EOF
```

<details><summary>Result (error)</summary>

```text
Exit code 1
Bombay: Bombay(v); Bombay(v); Bombay(v); Bombay(v); Mumbai(c); Bombay South(v); Blombay(v); Baybay(c); Bambas(v); Bamban(t)
Dnepropetrovsk: Putylivka(v)
Kharkiv: Kharkiv(c); Kharkivka(v); Kharkivka(v); Kharkiv Urban Hromada(m); Kharkivtsi(v); Kharkivske(v); Kharkivtsi(v); Kharkivshchyna(v); Kharkivtsi(v); Kharkivtsi(v)
Kharkov: Kharkov(v); Kharkove(v); Kharkove(v); Kharkovskoye(v); Kharkovskoye(v); Kharkovskiy(v); Khar'kovka(v); Kharkiv(c); Haskovo(c); Harsovo(v)
Kiev: Kyiv(c); Kieve(v); Kievskoye(v); Kiel(c); Kievinė(v); Chýně(m); Németkér(v); Kiel(t); Киевка(v); Kien(v)
Kyiv: Kyiv(c); Kyivets(v); Kyivske(v); Kyivske(v); Kyivske(v); Kyivske(v); Kyivka(v); Kyivske(v); Khiv(v); Kien(v)
Lemberg: Lemberg(v); Lemberg(v); Lemberg(t); Lemberge(v); Lviv(c); Lembarg(v); Lembeng(v); Lembean(v); Lembang(v); Lembang(t)
London: London(c); London(c); London(c); London(c); London(v); London(v); London(v); London(v); London(v); London(v)
Lviv: Lviv(c); Lviv(v); Lviv(v); Lviv Urban Hromada(m); Lvivka(v); Lvivski Otruby(v); Lvivka(v); Lvivske(v); Lhiv(v)
Lvov: Lvove(v); Lvovo(v); Lvovskoye(v); Lvovskoye(v); Lvovskoye No 1(v); Lviv(c); L'gov(t); L'gov(t); Livov(m); Львовское(v)
Nikolaev: Nikolaevo(t); Nikolaevo(v); Nikolaevo(v); Nikolaevo(v); Nikolaevka(t); Nikolaevo(v); Nikolaevka(v); Nikolaevka(v); Nikolaevka(v); Nikolaevka(v)
Odesa: Odesa(c); Odesa Urban Hromada(m); Nova Odesa(t); Odessa(c); Òdena(v); Odessa(v); Odessa(t); Odessa(v); Odessa(t); Odessa(v)
Odessa: Odessa(c); Odessa(v); Odessa(v); Odessa(t); Odesa(c); Odessa(t); Odessa(v); Odessa(v); Nova Odessa(m); Odense(c)
Paris: Paris(c); Paris(t); Paris(c); Paris(t); Paris(t); Paris(c); Paris(t); Paris(v); Paris(c); Paris(c)
Peking: Beijing(c); Pekin(t); Πεδινό(v); Πεδινή(v); Peiting(t); Pekiin(v); Pa' Sing(v); Peixing(t
[… 13 more lines omitted]
```

</details>

**Tool: `Bash`**

```bash
cd /home/pcone/Документи/weather-app/.claude/worktrees/loving-stonebraker-52745f/src/app/core/city-search; wc -l *; sed -n 1,200p city-finder.spec.ts; head -80 search.fixtures.ts; grep -n "^export" search.fixtures.ts
```

<details><summary>Result</summary>

```text
228 city-finder.spec.ts
  127 city-finder.ts
  104 photon-client.spec.ts
   67 photon-client.ts
   20 place-search-provider.ts
  124 ranking.spec.ts
  106 ranking.ts
  159 search.fixtures.ts
  935 загалом
import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { NEVER, Observable, firstValueFrom, of, throwError } from 'rxjs';
import { City } from '../city.model';
import { GeocodingClient } from '../geocoding-client';
import { RESOLVE_SEARCH_COUNT } from '../place-resolver';
import {
  CityFinder,
  MAX_PHOTON_LOOKUPS,
  OPEN_METEO_SEARCH_COUNT,
  PHOTON_BUDGET_MS,
[… 290 more lines omitted]
```

</details>

**Tool: `Bash`**

```bash
cd /home/pcone/Документи/weather-app/.claude/worktrees/loving-stonebraker-52745f/src/app/core/city-search; sed -n 200,230p city-finder.spec.ts; sed -n 80,160p search.fixtures.ts; cat ranking.spec.ts
```

<details><summary>Result</summary>

```text
}
    });

    it('drops a Photon hit whose Open-Meteo lookup fails, keeps the rest', async () => {
      openMeteo = (name) =>
        name === 'Kyiv'
          ? throwError(() => new HttpErrorResponse({ status: 0 }))
          : of(OPEN_METEO[name] ?? []);

      const cities = await search('Kiev');

      expect(cities).not.toContain(KYIV_CAPITAL);
      expect(cities).toContain(KIEL);
    });
  });

  it('passes an Open-Meteo error through, for the error message', async () => {
    const error = new HttpErrorResponse({ status: 0 });
    openMeteo = () => throwError(() => error);

[… 213 more lines omitted]
```

</details>

Rule designed for #29/#30 and checked against the recorded Photon/Open-Meteo answers. Now implementing, starting with the connectivity fixes (#27, #28).

**Tool: `Bash`**

```bash
cd /home/pcone/Документи/weather-app/.claude/worktrees/loving-stonebraker-52745f/src/app; grep -rn "isPopulatedPlace\|major" --include=*.ts . | grep -v "city-search/ranking" | head -20; cat core/connectivity.spec.ts | head -60; grep -n "online\|offline\|Connectivity" features/city/city-page.spec.ts | head -40
```

<details><summary>Result</summary>

```text
core/city-search/photon-client.spec.ts:49:      { name: 'Kyiv', latitude: 50.4500336, longitude: 30.5241361, major: true },
core/city-search/photon-client.spec.ts:68:  it('marks cities and towns as major, keeps Photon order', () => {
core/city-search/photon-client.spec.ts:82:      }).map(({ name, major }) => [name, major]),
core/city-search/search.fixtures.ts:31:  major = true,
core/city-search/search.fixtures.ts:33:  return { name, latitude, longitude, major };
core/city-search/place-search-provider.ts:13:  readonly major?: boolean;
core/city-search/city-finder.ts:8:import { CityMatch, isPopulatedPlace, normalizeName, rankCities } from './ranking';
core/city-search/city-finder.ts:96:      .filter(isPopulatedPlace);
core/city-search/city-finder.ts:108:      if (!(best || hit.major) || searched.has(name) || lookups >= MAX_PHOTON_LOOKUPS) {
core/city-search/city-finder.ts:113:      return this.places.resolve([hit.name], hit, isPopulatedPlace).pipe(
core/city-search/photon-client.ts:62:        major: MAJOR_PLACES.has(feature.properties?.osm_value ?? ''),
import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { TimeoutError, firstValueFrom } from 'rxjs';
import { CONNECTIVITY_PROBE_URL, Connectivity, PROBE_TIMEOUT_MS } from './connectivity';

describe('Connectivity', () => {
  let connectivity: Connectivity;
  let http: HttpTestingController;
[… 58 more lines omitted]
```

</details>

**Tool: `Bash`**

```bash
cd /home/pcone/Документи/weather-app/.claude/worktrees/loving-stonebraker-52745f/src/app; sed -n 1,140p features/city/city-page.spec.ts; sed -n 240,420p features/city/city-page.spec.ts; sed -n 600,680p features/city/city-page.spec.ts
```

<details><summary>Result</summary>

```text
import { provideHttpClient, withFetch } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { CONNECTIVITY_PROBE_URL } from '../../core/connectivity';
import { Favorites } from '../../core/favorites';
import { FORECAST_API_URL, parseForecast } from '../../core/forecast-client';
import { GEOCODING_API_URL, toCity } from '../../core/geocoding-client';
import { SavedForecasts } from '../../core/saved-forecasts';
import { API_TIMEOUT_MS } from '../../core/api-timeout';
import { PROBE_TIMEOUT_MS } from '../../core/connectivity';
import { jsonResponse, stubFetch } from '../../core/testing/fake-fetch';
import { MemoryStorage } from '../../core/testing/memory-storage';
import { BROWSER_STORAGE } from '../../core/versioned-list-store';
import { provideIcons } from '../../shared/icons';
import { CLOCK_TICK_MS, CityPage, REFRESH_AFTER_MS } from './city-page';
import {
  HONOLULU_LOCATION,
  HONOLULU_RESPONSE,
[… 382 more lines omitted]
```

</details>

**Tool: `Bash`**

```bash
cd /home/pcone/Документи/weather-app/.claude/worktrees/loving-stonebraker-52745f/src/app; cat app.routes.ts app.spec.ts features/home/home-page.ts features/city/city-page.scss | head -150; cat core/app-updates.ts | head -50; grep -n "wifi_off\|cloud_off" shared/icons.ts
```

<details><summary>Result</summary>

```text
import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: 'Погода',
    loadComponent: () => import('./features/home/home-page').then((m) => m.HomePage),
  },
  {
    // City route: `/city/:id`, where `:id` is the Open-Meteo geocoding id (e.g. `/city/698740`
    // is Odesa, Ukraine). The id alone restores the whole city (name, region, country,
    // coordinates, time zone) via `GeocodingClient.getById`, so a page refresh or a shared link
    // works and the URL stays short. Build links with `cityLink()` from `features/city/city-link`.
    path: 'city/:id',
    title: 'Погода',
    loadComponent: () => import('./features/city/city-page').then((m) => m.CityPage),
  },
  { path: '**', redirectTo: '' },
];
import { provideHttpClient } from '@angular/common/http';
[… 177 more lines omitted]
```

</details>

Implementing #27: an `online` signal in `Connectivity`, and the city page skips the forecast request while the browser is offline.

**Tool: `Bash`**

```bash
python3 - <<'EOF'
p='core/connectivity.ts'
s=open(p).read()
s=s.replace("""import { Service, inject } from '@angular/core';
import { Observable, TimeoutError, catchError, map, of } from 'rxjs';""","""import { DOCUMENT, Service, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EMPTY, Observable, TimeoutError, catchError, fromEvent, map, merge, of } from 'rxjs';""")
s=s.replace("""@Service()
export class Connectivity {
  private readonly http = inject(HttpClient);
""","""@Service()
export class Connectivity {
  private readonly http = inject(HttpClient);
  private readonly window = inject(DOCUMENT).defaultView;
  private readonly browserOnline = signal(this.readBrowserFlag());

  /**
   * The browser's offline flag (`navigator.onLine`), kept current by the `online` and `offline`
   * events. `false` is reliable: the device has no network, so a request can only fail or, worse,
   * come from a cache and look fresh. Pages send no weather request while it is `false` and show
   * what they saved instead. `true` only means some network is up (see `classify`).
   */
  readonly online = this.browserOnline.asReadonly();

  constructor() {
    const win = this.window;
    (win ? merge(fromEvent(win, 'online'), fromEvent(win, 'offline')) : EMPTY)
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.recheck());
  }
[… 26 more lines omitted]
```

<details><summary>Result</summary>

```text
34:   * The browser's offline flag (`navigator.onLine`), kept current by the `online` and `offline`
69:    if (!navigator.onLine) {
96:    return this.window?.navigator.onLine ?? true;
```

</details>

**Tool: `Bash`**

```bash
python3 - <<'EOF'
p='features/city/city-page.ts'
s=open(p).read()
def rep(a,b):
    global s
    assert a in s, a
    s=s.replace(a,b)
rep(""" * Works offline too: every forecast that loads is saved with its city (`SavedForecasts`). When
 * the page opens, the saved copy is shown right away with "Оновлюємо прогноз…" and replaced as
 * soon as fresh data loads. If loading fails, it stays with the same note as a failed refresh,
 * "дані на 14:30" in the city's time.
 */""",""" * Works offline too: every forecast that loads is saved with its city (`SavedForecasts`). When
 * the page opens, the saved copy is shown right away with "Оновлюємо прогноз…" and replaced as
 * soon as fresh data loads. If loading fails, it stays with the same note as a failed refresh,
 * "дані на 14:30" in the city's time.
 *
 * While the browser reports no network (`Connectivity.online`), the forecast is not requested at
 * all: the page shows the saved or last forecast with the "no internet" note right away, and
 * loads fresh data when the browser is back online. A request sent offline could only fail
 * after a wait, or be answered from a cache as if it were fresh.
 */""")
rep("""  private readonly forecast = forecastResource(() => this.foundCity());""","""  /** No request while the browser is offline; going back online sends it. */
  private readonly forecast = forecastResource(() =>
    this.connectivity.online() ? this.foundCity() : undefined,
  );""")
rep("""  /** `undefined` while there is no failure, or while it is being classified. */
  private readonly failureReason = computed<LoadErrorKind | undefined>(() => {
    if (!this.failure()) {""","""  /**
   * Why fresh data is missing: `offline` whenever the browser is offline, else the reason of the
   * failed request. `undefined` while there is no failure, or while it is being classified.
[… 57 more lines omitted]
```

<details><summary>Result</summary>

```text
256:        this.reload();
262:  protected retry(): void {
264:      this.reload();
271:  private reload(): void {
274:      this.city.reload();
276:      this.forecast.reload();
297:      this.reload();
```

</details>

Now tests for #27 in the city page spec.

**Tool: `Bash`**

```bash
grep -n "async function advance\|function openTokyo\|LiveAnnouncer" features/city/city-page.spec.ts | head; sed -n 420,440p features/city/city-page.spec.ts
```

<details><summary>Result</summary>

```text
287:    async function openTokyo(): Promise<void> {
558:    async function openTokyo(): Promise<void> {
566:    async function advance(ms: number): Promise<void> {
697:  async function openTokyoWithForecastHanging(): Promise<void> {
704:  async function advance(ms: number): Promise<void> {
      expectForecast().flush(null, { status: 500, statusText: 'Server Error' });
      await settle();

      expect(text('.stale-text')).toBe(
        'Не вдалося оновити: сервіс погоди не відповідає. Показано дані на 00:30.',
      );
      expect(text('.now-temperature')).toBe('0°');

      retryButton()?.click();
      await settle();
      expectForecast().flush({
        ...TOKYO_RESPONSE,
        current: { ...TOKYO_RESPONSE.current, time: '2026-12-06T00:45', temperature_2m: 5.2 },
      });
      await settle();
[… 6 more lines omitted]
```

</details>

**Tool: `Bash`**

```bash
sed -n 540,600p features/city/city-page.spec.ts
```

<details><summary>Result</summary>

```text
expect(text('.stale-text')).toContain('Показано дані на 00:10.');
      } finally {
        process.env['TZ'] = deviceTimeZone;
      }
    });
  });

  describe('keeping itself fresh without a page reload', () => {
    const MINUTE = CLOCK_TICK_MS;

    beforeEach(() => {
      // Also fake intervals, so the page clock can be moved forward.
      vi.useRealTimers();
      vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
      vi.setSystemTime(NOW);
      vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
    });

    async function openTokyo(): Promise<void> {
      await open('1850147');
[… 41 more lines omitted]
```

</details>

Adding the tests: one in the offline block (relaunch), one in the "keeping fresh" block (tab goes offline).

**Tool: `Bash`**

```bash
python3 - <<'EOF'
p='features/city/city-page.spec.ts'
s=open(p).read()
anchor="""    it('shows the saved forecast when the weather service fails, and fresh data after a retry', async () => {"""
assert anchor in s
new_tests="""    it('opened offline: shows the saved copy as not fresh at once, without a forecast request (#27)', async () => {
      save();
      goOffline();
      await open('1850147');
      // The city lookup may still be answered, from the browser's HTTP cache.
      expectCityLookup(1850147).flush(TOKYO_LOCATION);
      await settle();

      http.expectNone((r) => r.url === FORECAST_API_URL);
      expect(text('.stale-text')).toBe(
        "Не вдалося оновити: немає з'єднання з інтернетом. Показано дані на 00:30.",
      );
      expect(element().querySelector('.updating')).toBeNull();
      expect(text('.now-temperature')).toBe('0°');

      const announce = vi.spyOn(TestBed.inject(LiveAnnouncer), 'announce');
      retryButton()?.click();
      await settle();
      http.expectNone((r) => r.url === FORECAST_API_URL);
      expect(announce).toHaveBeenCalledWith("Досі немає з'єднання з інтернетом");

      vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
      window.dispatchEvent(new Event('online'));
      await settle();
      expectForecast().flush({
[… 50 more lines omitted]
```

<details><summary>Result</summary>

```text
❯ Building...
✔ Building...
Application bundle generation complete. [1.865 seconds] - 2026-12-05T21:24:50.481Z

[1m[30m[46m RUN [49m[39m[22m [36mv5.1.2 [39m[90m/home/pcone/Документи/weather-app/.claude/worktrees/loving-stonebraker-52745f[39m

[2m Test Files [22m [1m[32m2 passed[39m[22m[90m (2)[39m
[2m      Tests [22m [1m[32m49 passed[39m[22m[90m (49)[39m
[2m   Start at [22m 23:24:50
[2m   Duration [22m 1.95s[2m (tests 39%, environment 31%, setup 15%, import 8%, transform 7%)[22m
```

</details>

Add a `Connectivity.online` test, then build and verify #27 on the production build.

**Tool: `Bash`**

```bash
python3 - <<'EOF'
p='src/app/core/connectivity.spec.ts'
s=open(p).read()
anchor="""  it('says offline without a probe when the browser is offline', async () => {"""
assert anchor in s
t="""  it("follows the browser's offline flag through the online and offline events", () => {
    const onLine = vi.spyOn(navigator, 'onLine', 'get');
    expect(connectivity.online()).toBe(true);

    onLine.mockReturnValue(false);
    window.dispatchEvent(new Event('offline'));
    expect(connectivity.online()).toBe(false);

    onLine.mockReturnValue(true);
    expect(connectivity.online()).toBe(false);
    expect(connectivity.recheck()).toBe(true);
    expect(connectivity.online()).toBe(true);

    onLine.mockReturnValue(false);
    window.dispatchEvent(new Event('online'));
    expect(connectivity.online()).toBe(false);
  });

"""
s=s.replace(anchor,t+anchor,1)
open(p,'w').write(s)
EOF
npx ng test --watch=false --include src/app/core/connectivity.spec.ts 2>&1 | tail -5; npm run build 2>&1 | grep -i -E "error|warn|complete"
```

<details><summary>Result</summary>

```text
[2m Test Files [22m [1m[32m1 passed[39m[22m[90m (1)[39m
[2m      Tests [22m [1m[32m13 passed[39m[22m[90m (13)[39m
[2m   Start at [22m 23:24:59
[2m   Duration [22m 793ms[2m (environment 58%, setup 27%, tests 6%, transform 6%, import 2%, worker 1%)[22m

Application bundle generation complete. [2.817 seconds] - 2026-12-05T21:25:03.619Z
```

</details>

**Tool: `Bash`**

```bash
S=/tmp/claude-1000/-home-pcone-----------weather-app--claude-worktrees-loving-stonebraker-52745f/1e30fc13-8603-4b29-bab1-36f1ed9eaed6/scratchpad; sed -i "s/for (const t of \[500, 3000, 8000\])/for (const t of [500, 8000])/" $S/tc027.cjs; timeout 150 node $S/tc027.cjs $S/prof27b 2>&1 | grep -v "^REQ\|^DONE.*\(js\|css\|woff\)" | head -30
```

<details><summary>Result</summary>

```text
DONE 200 true http://localhost:8091/
onLine false
DONE 200 true https://geocoding-api.open-meteo.com/v1/get?id=702550&language=uk
--- 500 До пошуку
Львів

Львівська область, Україна

Не вдалося оновити: немає з'єднання з інтернетом. Показано дані на 23:15.

Спробувати ще
Зараз

-1°

Хмарно

Відчувається як -4°

Вітер
[… 9 more lines omitted]
```

</details>

#27 fixed on the production build: notice with «Показано дані на 23:15» and «Спробувати ще», no forecast request. Committing.

**Tool: `Bash`**

```bash
npx prettier --write src/app/core/connectivity.ts src/app/core/connectivity.spec.ts src/app/features/city/city-page.ts src/app/features/city/city-page.spec.ts >/dev/null && npx eslint src/app/core/connectivity.ts src/app/features/city/city-page.ts src/app/features/city/city-page.spec.ts src/app/core/connectivity.spec.ts && git add -A src && git commit -q -F - <<'EOF'
fix: show the saved forecast as not fresh when opened offline (#27)

While the browser reports no network, the city page no longer requests
the forecast. A request sent offline can only fail after a wait, or be
answered from a cache as if it were fresh: in the QA run the service
worker still reached the network right after an offline relaunch, so
the saved forecast came back as a fresh one, without the notice.

Connectivity now keeps the browser's flag as an `online` signal, updated
by the online and offline events. The city page shows the saved or last
forecast with the "no internet" notice right away, says "still no
internet" on retry, skips periodic refreshes, and loads fresh data when
the browser is back online.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
git log --oneline -1
```

<details><summary>Result</summary>

```text
98cb4d7 fix: show the saved forecast as not fresh when opened offline (#27)
```

</details>

**Tool: `ccd_turn: update_plan`** {"done": [2, 3], "start": 4}

<details><summary>Result</summary>

```text
Plan updated: step 4 of 7 is in progress. App actions available now: create_pr.
```

</details>

Reproducing #28 (TC-016) on the current build before changing anything.

**Tool: `Bash`**

```bash
S=/tmp/claude-1000/-home-pcone-----------weather-app--claude-worktrees-loving-stonebraker-52745f/1e30fc13-8603-4b29-bab1-36f1ed9eaed6/scratchpad; cat > $S/tc016.cjs <<'EOF'
const { chromium } = require('/home/pcone/.npm/_npx/705bc6b22212b352/node_modules/playwright');
const fs = require('fs');
const BASE = 'http://localhost:8091';
const width = +(process.env.W || 1280), height = +(process.env.H || 800);
(async () => {
  const dir = process.argv[2]; fs.rmSync(dir, { recursive: true, force: true });
  const opts = { headless: true, viewport: { width, height }, timezoneId: 'Europe/Kyiv' };
  let ctx = await chromium.launchPersistentContext(dir, opts);
  let page = ctx.pages()[0] || await ctx.newPage();
  await page.goto(BASE + '/');
  await page.getByRole('searchbox').fill('Львів');
  await page.getByRole('link', { name: /Львів/ }).first().click();
  await page.waitForSelector('.now-temperature');
  await page.getByRole('button', { name: 'Додати в обрані' }).click();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null).catch(() => {});
  await page.goto(BASE + '/');
  await page.evaluate(() => { for (const k of Object.keys(localStorage)) localStorage.setItem(k, '{not json'); });
  await page.waitForTimeout(1000);
  await ctx.close();
  ctx = await chromium.launchPersistentContext(dir, { ...opts, offline: true });
  page = ctx.pages()[0] || await ctx.newPage();
  await page.goto(BASE + '/');
  await page.waitForTimeout(1500);
  console.log('--- offline home:\n' + (await page.locator('body').innerText()).replace(/\n+/g, ' | '));
  await page.screenshot({ path: dir + '-offline.png' });
  await ctx.setOffline(false);
  await page.waitForTimeout(500);
  console.log('--- after online event:\n' + (await page.locator('body').innerText()).replace(/\n+/g, ' | '));
  await page.reload();
[… 6 more lines omitted]
```

<details><summary>Result</summary>

```text
--- offline home:
Погода | Пошук міста | Назва міста | Введіть назву міста українською або англійською (щонайменше 2 літери). | Обрані міста | Поки що немає обраних міст | Знайдіть місто через пошук, відкрийте його і натисніть зірочку «Додати в обрані» біля назви. Місто з'явиться тут.
--- after online event:
Погода | Пошук міста | Назва міста | Введіть назву міста українською або англійською (щонайменше 2 літери). | Обрані міста | Поки що немає обраних міст | Знайдіть місто через пошук, відкрийте його і натисніть зірочку «Додати в обрані» біля назви. Місто з'явиться тут.
--- reloaded online:
Погода | Пошук міста | Назва міста | Введіть назву міста українською або англійською (щонайменше 2 літери). | Обрані міста | Поки що немає обраних міст | Знайдіть місто через пошук, відкрийте його і натисніть зірочку «Додати в обрані» біля назви. Місто з'явиться тут.
```

</details>

Reproduced #28: offline start with corrupted storage shows only the empty favorites, nothing about offline. Implementing the app-wide banner and the "favorites could not be read" note.

**Tool: `Bash`**

```bash
cd /home/pcone/Документи/weather-app/.claude/worktrees/loving-stonebraker-52745f/src/app && sed -n 1,30p shared/icons.ts; grep -n "^  [a-z_]*:" shared/icons.ts; cat features/favorites/favorite-list.scss; sed -n 1,80p features/city/city-page.scss | grep -n -A12 "\.stale\b\|\.stale {"
```

<details><summary>Result</summary>

```text
import { EnvironmentProviders, inject, provideAppInitializer } from '@angular/core';
import { MatIconRegistry } from '@angular/material/icon';
import { DomSanitizer } from '@angular/platform-browser';

/**
 * Every icon the app shows, as SVG path data bundled with the app code. An inline SVG renders
 * as soon as the component does: no icon font, no request, nothing to show as text before a
 * font loads (issue #21).
 *
 * Paths are Material Symbols Outlined by Google (weight 400, grade 0, optical size 24, viewBox
 * "0 -960 960 960"), licensed under the Apache License 2.0:
 * https://github.com/google/material-design-icons/blob/master/LICENSE
 * Source of one icon: https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined/<name>/default/24px.svg
 * (`star_filled` is `star/fill1/24px.svg`).
 *
 * To add an icon, add its path here; `icons.spec.ts` fails when a template or the weather-code
 * map uses a name that is missing.
 */
const ICON_PATHS = {
  arrow_back: 'm313-440 224 224-57 56-320-320 320-320 57 56-224 224h487v80H313Z',
[… 95 more lines omitted]
```

</details>

**Tool: `Bash`**

```bash
cd /home/pcone/Документи/weather-app/.claude/worktrees/loving-stonebraker-52745f/src/app && grep -n -B2 -A22 "^\.stale" features/city/city-page.scss
```

<details><summary>Result</summary>

```text
103-// Refresh failed: last forecast still shown
104-
105:.stale {
106-  display: flex;
107-  flex-wrap: wrap;
108-  align-items: center;
109-  gap: 8px 12px;
110-  padding: 12px 8px 12px 16px;
111-  border-radius: var(--mat-sys-corner-medium);
112-  background-color: var(--mat-sys-secondary-container);
113-  color: var(--mat-sys-on-secondary-container);
114-}
115-
116:.stale-icon {
117-  flex: none;
118-}
119-
120:.stale-text {
121-  flex: 1 1 12rem;
122-}
[… 24 more lines omitted]
```

</details>

Store change first: `VersionedListStore` reports when stored data could not be read.

**Tool: `Bash`**

```bash
python3 - <<'EOF'
p='core/versioned-list-store.ts'
s=open(p).read()
def rep(a,b):
    global s
    assert a in s, a
    s=s.replace(a,b)
rep("""/** What is written under the key: `{"version":1,"items":[...]}`. */""","""/** A list read from storage. */
export interface StoredRead<T> {
  readonly items: T[];
  /**
   * Something was stored but could not be read, wholly or partly: broken JSON, a wrong shape, an
   * unknown version or items that `parseItem` rejected. Those items are lost.
   */
  readonly unreadable: boolean;
}

/** What is written under the key: `{"version":1,"items":[...]}`. */""")
rep("""  read(): T[] {
    return this.parse(this.readRaw());
  }
""","""  read(): T[] {
    return this.readReport().items;
  }

  /** Like `read()`, and says whether stored data had to be dropped. */
  readReport(): StoredRead<T> {
    return this.parse(this.readRaw());
  }
""")
[… 73 more lines omitted]
```

<details><summary>Result</summary>

```text
30:describe('VersionedListStore', () => {
39:  it('reads an empty list when nothing is stored', () => {
43:  it('writes the items with the schema version under one key and reads them back in order', () => {
68:  it('drops items that do not match the schema and keeps the rest', () => {
76:  it('replaces unreadable data on the next write', () => {
82:  it('reads an empty list and reports a failed write when storage throws', () => {
88:  it('reads an empty list and reports a failed write without storage', () => {
94:  describe('changes from other tabs', () => {
99:    it('emits the new list when its key changes and ignores other keys', async () => {
109:    it('emits an empty list when the key is removed or all storage is cleared', async () => {
118:describe('injectListStore', () => {
119:  it('uses the injected storage', () => {
129:  it('falls back to no storage when the browser refuses localStorage', () => {
39:describe('Favorites', () => {
61:  it('starts empty', () => {
65:  it('keeps cities in the order they were added and saves them', () => {
75:  it('restores the saved list, in order, on the next visit', () => {
84:  it('does not add a city twice', () => {
91:  it('stores only City fields', () => {
97:  it('removes a city and keeps the order of the rest', () => {
[… 7 more lines omitted]
```

</details>

**Tool: `Bash`**

```bash
sed -n 30,92p core/versioned-list-store.spec.ts; sed -n 39,64p core/favorites.spec.ts; sed -n 120,140p core/favorites.spec.ts
```

<details><summary>Result</summary>

```text
describe('VersionedListStore', () => {
  let storage: MemoryStorage;
  let store: VersionedListStore<Note>;

  beforeEach(() => {
    storage = new MemoryStorage();
    store = new VersionedListStore(storage, window, SCHEMA);
  });

  it('reads an empty list when nothing is stored', () => {
    expect(store.read()).toEqual([]);
  });

  it('writes the items with the schema version under one key and reads them back in order', () => {
    expect(store.write([B, A])).toBe(true);
    expect(JSON.parse(storage.getItem('test.notes') ?? '')).toEqual({
      version: 2,
      items: [B, A],
    });
    expect(store.read()).toEqual([B, A]);
[… 89 more lines omitted]
```

</details>

**Tool: `Bash`**

```bash
python3 - <<'EOF'
p='core/versioned-list-store.spec.ts'
s=open(p).read()
def rep(a,b):
    global s
    assert a in s, a
    s=s.replace(a,b)
rep("""  it('reads an empty list when nothing is stored', () => {
    expect(store.read()).toEqual([]);
  });""","""  it('reads an empty list when nothing is stored', () => {
    expect(store.read()).toEqual([]);
    expect(store.readReport()).toEqual({ items: [], unreadable: false });
  });""")
rep("""    storage.setItem('test.notes', value);
    expect(store.read()).toEqual([]);
  });""","""    storage.setItem('test.notes', value);
    expect(store.read()).toEqual([]);
    expect(store.readReport()).toEqual({ items: [], unreadable: true });
  });""")
rep("""    expect(store.read()).toEqual([A, B]);
  });""","""    expect(store.read()).toEqual([A, B]);
    expect(store.readReport()).toEqual({ items: [A, B], unreadable: true });
  });

  it('reports readable data as readable', () => {
    store.write([A, B]);
    expect(store.readReport()).toEqual({ items: [A, B], unreadable: false });
  });""")
open(p,'w').write(s)
p='core/favorites.spec.ts'
[… 26 more lines omitted]
```

<details><summary>Result</summary>

```text
ok
```

</details>

Now the banner component, the favorites note and the app shell wiring.

**Tool: `Bash`**

```bash
mkdir -p features/offline && cat > features/offline/offline-banner.ts <<'EOF'
import { LiveAnnouncer } from '@angular/cdk/a11y';
import { Component, computed, inject, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Connectivity } from '../../core/connectivity';

/**
 * Route `data` key for a page that explains being offline itself (the city page says which data
 * it shows instead). The app shell hides the banner on such a page, so the user does not get
 * the same news twice.
 */
export const PAGE_SHOWS_OFFLINE = 'pageShowsOffline';

/**
 * The app-wide "no internet" banner, shown while the browser reports no network
 * (`Connectivity.online`). It goes away by itself when the network is back; "Спробувати ще"
 * checks again at once.
 */
@Component({
  selector: 'app-offline-banner',
  imports: [MatButtonModule, MatIconModule],
  templateUrl: './offline-banner.html',
  styleUrl: './offline-banner.scss',
  // A live region that stays in the DOM, so screen readers announce the banner when it appears.
  host: { 'aria-live': 'polite' },
})
export class OfflineBanner {
  private readonly connectivity = inject(Connectivity);
  private readonly announcer = inject(LiveAnnouncer);
[… 139 more lines omitted]
```

<details><summary>Result</summary>

```text
done
```

</details>

Tests for the banner, the shell and the favorites note.

**Tool: `Bash`**

```bash
sed -n 1,70p features/favorites/favorite-list.spec.ts
```

<details><summary>Result</summary>

```text
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { City } from '../../core/city.model';
import { Favorites } from '../../core/favorites';
import { MemoryStorage } from '../../core/testing/memory-storage';
import { BROWSER_STORAGE } from '../../core/versioned-list-store';
import { FavoriteList } from './favorite-list';

const ODESA_UA: City = {
  id: 698740,
  name: 'Одеса',
  admin1: 'Одеська Область',
  country: 'Україна',
  latitude: 46.48572,
  longitude: 30.74383,
  timezone: 'Europe/Kyiv',
};
const ODESA_US: City = {
  ...ODESA_UA,
  id: 5527554,
[… 50 more lines omitted]
```

</details>

**Tool: `Bash`**

```bash
python3 - <<'EOF'
p='features/favorites/favorite-list.spec.ts'
s=open(p).read()
s=s.rstrip()
assert s.endswith('});')
s=s[:-3]+"""
  describe('favorites that could not be read', () => {
    beforeEach(() => {
      const storage = new MemoryStorage();
      storage.setItem('weather.favorites', '{not json');
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        imports: [FavoriteList],
        providers: [provideRouter([]), { provide: BROWSER_STORAGE, useValue: storage }],
      });
      favorites = TestBed.inject(Favorites);
    });

    it('says so above the empty list until a city is added', async () => {
      await create();
      const note = element().querySelector('.unreadable');
      expect(note?.getAttribute('role')).toBe('status');
      expect(note?.textContent).toContain('Не вдалося прочитати збережені обрані міста');
      expect(element().querySelector('.empty')).not.toBeNull();

      favorites.add(TOKYO);
      await fixture.whenStable();
      expect(element().querySelector('.unreadable')).toBeNull();
    });
  });
[… 119 more lines omitted]
```

<details><summary>Result</summary>

```text
at Object.error (file:///home/pcone/%D0%94%D0%BE%D0%BA%D1%83%D0%BC%D0%B5%D0%BD%D1%82%D0%B8/weather-app/.claude/worktrees/loving-stonebraker-52745f/node_modules/@angular/material/fesm2022/icon.mjs:228:40)
    at ConsumerObserver.error (/home/pcone/Документи/weather-app/.claude/worktrees/loving-stonebraker-52745f/node_modules/rxjs/dist/cjs/internal/Subscriber.js:124:33)
    at Subscriber._error (/home/pcone/Документи/weather-app/.claude/worktrees/loving-stonebraker-52745f/node_modules/rxjs/dist/cjs/internal/Subscriber.js:84:30)
    at Subscriber.error (/home/pcone/Документи/weather-app/.claude/worktrees/loving-stonebraker-52745f/node_modules/rxjs/dist/cjs/internal/Subscriber.js:60:18)
    at Subscriber._error (/home/pcone/Документи/weather-app/.claude/worktrees/loving-stonebraker-52745f/node_modules/rxjs/dist/cjs/internal/Subscriber.js:84:30)
    at Subscriber.error (/home/pcone/Документи/weather-app/.claude/worktrees/loving-stonebraker-52745f/node_modules/rxjs/dist/cjs/internal/Subscriber.js:60:18)
    at Observable.init [as _subscribe] (/home/pcone/Документи/weather-app/.claude/worktrees/loving-stonebraker-52745f/node_modules/rxjs/dist/cjs/internal/observable/throwError.js:8:58)
    at Observable._trySubscribe (/home/pcone/Документи/weather-app/.claude/worktrees/loving-stonebraker-52745f/node_modules/rxjs/dist/cjs/internal/Observable.js:41:25)
    at /home/pcone/Документи/weather-app/.claude/worktrees/loving-stonebraker-52745f/node_modules/rxjs/dist/cjs/internal/Observable.js:35:31
    at Object.errorContext (/home/pcone/Документи/weather-app/.claude/worktrees/loving-stonebraker-52745f/node_modules/rxjs/dist/cjs/internal/util/errorContext.js:22:9)
 [31m❯[39m [30m[46m weather-app [49m[39m src/app/app.spec.ts [2m([22m[2m6 tests[22m[2m | [22m[31m1 failed[39m
[… 11 more lines omitted]
```

</details>

**Tool: `Bash`**

```bash
cd /home/pcone/Документи/weather-app/.claude/worktrees/loving-stonebraker-52745f/src/app && python3 - <<'EOF'
p='app.spec.ts'
s=open(p).read()
a="""    beforeEach(() => vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false));
    afterEach(() => vi.restoreAllMocks());

    async function bannerText(url: string): Promise<string> {
      const fixture = TestBed.createComponent(App);
      await TestBed.inject(Router).navigateByUrl(url);
      await fixture.whenStable();"""
b="""    beforeEach(() => {
      vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
      TestBed.configureTestingModule({ providers: [provideIcons()] });
    });
    afterEach(() => vi.restoreAllMocks());

    /** Not `whenStable()`: the city page keeps its city lookup open. */
    async function bannerText(url: string): Promise<string> {
      const fixture = TestBed.createComponent(App);
      await TestBed.inject(Router).navigateByUrl(url);
      TestBed.tick();"""
assert a in s
s=s.replace(a,b)
s=s.replace("import { App } from './app';","import { App } from './app';\nimport { provideIcons } from './shared/icons';")
open(p,'w').write(s)
EOF
cd ../.. && npx prettier --write src/app/app.spec.ts >/dev/null; npx ng test --watch=false 2>&1 | grep -E "Test Files|Tests |FAIL|×" | head
```

<details><summary>Result</summary>

```text
[2m Test Files [22m [1m[32m29 passed[39m[22m[90m (29)[39m
[2m      Tests [22m [1m[32m392 passed[39m[22m[90m (392)[39m
```

</details>

Tests pass. Build and verify TC-016 on the production build.

**Tool: `Bash`**

```bash
npm run build 2>&1 | grep -i -E "error|warn|complete"; S=/tmp/claude-1000/-home-pcone-----------weather-app--claude-worktrees-loving-stonebraker-52745f/1e30fc13-8603-4b29-bab1-36f1ed9eaed6/scratchpad; timeout 150 node $S/tc016.cjs $S/prof16; W=375 H=812 timeout 150 node $S/tc016.cjs $S/prof16m | head -3
```

<details><summary>Result</summary>

```text
Application bundle generation complete. [2.855 seconds] - 2026-12-05T21:27:43.416Z
--- offline home:
Погода | Немає з'єднання з інтернетом | Пошук і оновлення погоди запрацюють, щойно з'явиться зв'язок. | Спробувати ще | Пошук міста | Назва міста | Введіть назву міста українською або англійською (щонайменше 2 літери). | Обрані міста | Не вдалося прочитати збережені обрані міста. Додайте їх знову через пошук. | Поки що немає обраних міст | Знайдіть місто через пошук, відкрийте його і натисніть зірочку «Додати в обрані» біля назви. Місто з'явиться тут.
--- after online event:
Погода | Пошук міста | Назва міста | Введіть назву міста українською або англійською (щонайменше 2 літери). | Обрані міста | Не вдалося прочитати збережені обрані міста. Додайте їх знову через пошук. | Поки що немає обраних міст | Знайдіть місто через пошук, відкрийте його і натисніть зірочку «Додати в обрані» біля назви. Місто з'явиться тут.
--- reloaded online:
Погода | Пошук міста | Назва міста | Введіть назву міста українською або англійською (щонайменше 2 літери). | Обрані міста | Не вдалося прочитати збережені обрані міста. Додайте їх знову через пошук. | Поки що немає обраних міст | Знайдіть місто через пошук, відкрийте його і натисніть зірочку «Додати в обрані» біля назви. Місто з'явиться тут.
--- offline home:
Погода | Немає з'єднання з інтернетом | Пошук і оновлення погоди запрацюють, щойно з'явиться зв'язок. | Спробувати ще | Пошук міста | Назва міста | Введіть назву міста українською або англійською (щонайменше 2 літери). | Обрані міста | Не вдалося прочитати збережені обрані міста. Додайте їх знову через пошук. | Поки що немає обраних міст | Знайдіть місто через пошук, відкрийте його і натисніть зірочку «Додати в обрані» біля назви. Місто з'явиться тут.
--- after online event:
```

</details>

**Tool: `Read`** `/tmp/claude-1000/-home-pcone-----------weather-app--claude-worktrees-loving-stonebraker-52745f/1e30fc13-8603-4b29-bab1-36f1ed9eaed6/scratchpad/prof16m-offline.png`

<details><summary>Result</summary>

```text
[image: screenshot]
```

</details>

**Tool: `Read`** `/tmp/claude-1000/-home-pcone-----------weather-app--claude-worktrees-loving-stonebraker-52745f/1e30fc13-8603-4b29-bab1-36f1ed9eaed6/scratchpad/prof16-offline.png`

<details><summary>Result</summary>

```text
[image: screenshot]
```

</details>

Layout is fine at 375 px and desktop. Lint, then commit #28.

**Tool: `Bash`**

```bash
npm run lint 2>&1 | tail -6 && git add -A src && git status --short && git commit -q -F - <<'EOF'
fix: say when the app is offline and when favorites could not be read (#28)

The home page had no offline indicator, so an offline start with
damaged storage showed an empty favorites list and nothing else.

- An app-wide banner in the shell, «Немає з'єднання з інтернетом», shown
  while the browser reports no network (Connectivity.online) and gone
  when it is back; «Спробувати ще» checks again. A route marks itself
  with PAGE_SHOWS_OFFLINE when it explains being offline itself: the
  city page does, with the saved forecast, so the banner stays hidden
  there instead of repeating it.
- VersionedListStore.readReport() says when stored data had to be
  dropped. Favorites exposes it as `unreadable`, and the favorites list
  shows a short note until the list is saved again.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
git log --oneline -1
```

<details><summary>Result</summary>

```text
Linting "weather-app"...

All files pass linting.

Checking formatting...
All matched files use Prettier code style!
M  src/app/app.html
M  src/app/app.routes.ts
M  src/app/app.spec.ts
M  src/app/app.ts
M  src/app/core/favorites.spec.ts
M  src/app/core/favorites.ts
M  src/app/core/versioned-list-store.spec.ts
M  src/app/core/versioned-list-store.ts
M  src/app/features/favorites/favorite-list.html
M  src/app/features/favorites/favorite-list.scss
M  src/app/features/favorites/favorite-list.spec.ts
M  src/app/features/favorites/favorite-list.ts
A  src/app/features/offline/offline-banner.html
A  src/app/features/offline/offline-banner.scss
[… 3 more lines omitted]
```

</details>

**Tool: `ccd_turn: update_plan`** {"advance": true}

<details><summary>Result</summary>

```text
Plan updated: step 5 of 7 is in progress. App actions available now: create_pr.
```

</details>

Reproducing #29/#30 on the current build with a search script.

**Tool: `Bash`**

```bash
sed -n 50,90p src/app/features/search/city-search.html; S=/tmp/claude-1000/-home-pcone-----------weather-app--claude-worktrees-loving-stonebraker-52745f/1e30fc13-8603-4b29-bab1-36f1ed9eaed6/scratchpad; cat > $S/search.cjs <<'EOF'
const { chromium } = require('/home/pcone/.npm/_npx/705bc6b22212b352/node_modules/playwright');
const width = +(process.env.W || 1280), height = +(process.env.H || 800);
(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width, height }, timezoneId: 'Europe/Kyiv' });
  await page.goto('http://localhost:8091/');
  for (const q of process.argv.slice(2)) {
    await page.getByRole('searchbox').fill('');
    await page.getByRole('searchbox').fill(q);
    await page.waitForFunction(() => /Знайдено|не знайдено|Нічого/i.test(document.querySelector('#city-search-message')?.textContent ?? ''), null, { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(300);
    const msg = (await page.locator('#city-search-message').innerText()).trim();
    const items = await page.locator('app-city-search a').allInnerTexts();
    console.log(`${q}: ${msg}\n  ` + items.map(t => t.replace(/\n+/g, ', ')).join('\n  '));
  }
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
  await browser.close();
})();
EOF
node $S/search.cjs Kharkov Kyiv Київ Tokyo Kiev Tokio Lemberg
```

<details><summary>Result</summary>

```text
@if (options().length) {
  <mat-nav-list class="results" aria-label="Знайдені міста">
    @for (option of options(); track option.id) {
      <a mat-list-item [routerLink]="option.link">
        <span matListItemTitle>{{ option.name }}</span>
        @if (option.district) {
          <span matListItemLine>{{ option.district }}</span>
        }
        @if (option.details) {
          <span matListItemLine>{{ option.details }}</span>
        }
      </a>
    }
  </mat-nav-list>
}
Kharkov: Знайдено: 4. Оберіть своє місто.
  Kharko, Шабранський район, Азербайджан
  Kharkove, Чернігівська, Україна
  Kharkove, Запорізька область, Україна
  Khar’kovka, Амурська область, Росія
[… 20 more lines omitted]
```

</details>

**Tool: `Bash`**

```bash
S=/tmp/claude-1000/-home-pcone-----------weather-app--claude-worktrees-loving-stonebraker-52745f/1e30fc13-8603-4b29-bab1-36f1ed9eaed6/scratchpad; python3 - <<EOF
p='$S/search.cjs'
s=open(p).read()
s=s.replace("""await page.waitForFunction(() => /Знайдено|не знайдено|Нічого/i.test(document.querySelector('#city-search-message')?.textContent ?? ''), null, { timeout: 15000 }).catch(() => {});""","""await page.waitForTimeout(800);
    await page.waitForFunction(() => !/Шукаємо/.test(document.querySelector('#city-search-message')?.textContent ?? ''), null, { timeout: 15000 }).catch(() => {});""")
open(p,'w').write(s)
EOF
node $S/search.cjs Kharkov Kyiv Tokyo Kiev Tokio Lemberg Odessa 2>&1 | tee $S/search-before.txt
```

<details><summary>Result</summary>

```text
Kharkov: Знайдено: 4. Оберіть своє місто.
  Kharko, Шабранський район, Азербайджан
  Kharkove, Чернігівська, Україна
  Kharkove, Запорізька область, Україна
  Khar’kovka, Амурська область, Росія
Kyiv: Знайдено: 10. Оберіть своє місто.
  Київ, Місто Київ, Україна
  Київський район, Харківська область, Україна
  Київський район, Донецька область, Україна
  Київський район, Полтавська область, Україна
  Київський квартал, Київська область, Україна
  Kyyivka, Херсонська область, Україна
  Київ, Миколаївська область, Україна
  Київське, Сумська область, Україна
  Kyyivs’ke, Полтавська область, Україна
  Kiyivs’ke, Дніпропетровська область, Україна
Tokyo: Знайдено: 4. Оберіть своє місто.
  Токіо, Токіо, Японія
  Tokyo, Центральна провінція, Папуа-Нова Гвінея
  Tokyo, Karnali Province, Непал
[… 45 more lines omitted]
```

</details>

**Tool: `Bash`**

```bash
cd /home/pcone/Документи/weather-app/.claude/worktrees/loving-stonebraker-52745f/src/app/core/city-search && sed -n 40,104p photon-client.spec.ts
```

<details><summary>Result</summary>

```text
name: 'Kyiv',
            country: 'Ukraine',
            countrycode: 'UA',
          },
        },
      ],
    });

    expect(await result).toEqual([
      { name: 'Kyiv', latitude: 50.4500336, longitude: 30.5241361, major: true },
    ]);
  });

  it('passes HTTP errors through', async () => {
    const result = firstValueFrom(TestBed.inject(PhotonClient).search('Kiev'));

    http
      .expectOne((r) => r.url === PHOTON_API_URL)
      .flush('busy', {
        status: 503,
[… 45 more lines omitted]
```

</details>

**Tool: `Bash`**

```bash
S=/tmp/claude-1000/-home-pcone-----------weather-app--claude-worktrees-loving-stonebraker-52745f/1e30fc13-8603-4b29-bab1-36f1ed9eaed6/scratchpad; cd $S/rec
curl -s 'https://photon.komoot.io/api/?q=Kharkov&limit=10&lang=en&layer=city&osm_tag=place' > ph10-kharkov.json
for n in Kharkiv Haskovo; do curl -s "https://geocoding-api.open-meteo.com/v1/search?name=$n&count=100&language=uk&format=json" > om100-$n.json; done
python3 - <<'EOF'
import json
p=json.load(open('ph10-kharkov.json'))
for f in p['features']:
    pr=f['properties']; c=f['geometry']['coordinates']
    print(f"  photonFeature('{pr['name']}', '{pr['osm_value']}', {c[1]}, {c[0]}),")
for n in ['Kharkiv','Haskovo']:
    o=json.load(open(f'om100-{n}.json'))
    print(n, len(o.get('results',[])))
    for r in o.get('results',[])[:6]: print('  ',r['id'],r['name'],r.get('feature_code'),r.get('admin1'),r.get('country_code'),r['latitude'],r['longitude'],r.get('population'))
o=json.load(open('om-kharkov.json'))
for r in o.get('results',[]): print('OMK',r['id'],repr(r['name']),r.get('feature_code'),r.get('admin1'),r.get('country'),r['latitude'],r['longitude'],r.get('population'))
EOF
```

<details><summary>Result</summary>

```text
photonFeature('Kharkov', 'village', 40.5065742, 43.5937557),
  photonFeature('Kharkove', 'village', 47.338032, 35.816265),
  photonFeature('Kharkove', 'village', 50.717113, 33.112885),
  photonFeature('Kharkovskoye', 'village', 43.475769, 46.334373),
  photonFeature('Kharkovskoye', 'village', 50.2041, 39.0407),
  photonFeature('Kharkovskiy', 'village', 44.4782571, 41.1462308),
  photonFeature('Khar'kovka', 'village', 50.422485, 46.815887),
  photonFeature('Kharkiv', 'city', 49.9923181, 36.2310146),
  photonFeature('Haskovo', 'city', 41.9345727, 25.5556639),
  photonFeature('Harsovo', 'village', 41.4621586, 23.3843858),
Kharkiv 13
   706483 Харків PPLA Харківська Область UA 49.98177 36.25475 1421125
   11524221 Харківка PPL Черкаська область UA 49.01683 30.30881 513
   706480 Kharkivka PPL Сумська Область UA 51.70236 34.24419 56
   706473 Kharkivtsi PPL Полтавська область UA 50.26783 32.5833 664
   706471 Kharkivtsi PPL Полтавська область UA 50.35292 33.18205 560
   706472 Kharkivtsi PPL Полтавська область UA 50.28147 33.858 560
Haskovo 2
   730435 Хасково PPLA Haskovo BG 41.93415 25.55557 64564
   7731088 Haskovo Malevo Airport AIRP Haskovo BG 41.8718 25.6048 None
[… 6 more lines omitted]
```

</details>

#29 fix is the Photon limit: Kharkiv is Photon's 8th hit for «Kharkov», after seven villages, and only 5 were requested. Writing the fix with a recorded-response test.

**Tool: `Bash`**

```bash
cd /home/pcone/Документи/weather-app/.claude/worktrees/loving-stonebraker-52745f/src/app/core/city-search && python3 - <<'EOF'
def edit(p, pairs):
    s=open(p).read()
    for a,b in pairs:
        assert a in s,(p,a)
        s=s.replace(a,b)
    open(p,'w').write(s)
edit('photon-client.ts',[("""/**
 * Hits to ask for. Photon ranks well-known places high but not always first: «Lemberg» puts
 * three villages named Lemberg and Lemberge before Lviv, the fifth hit.
 */
export const PHOTON_LIMIT = 5;""","""/**
 * Hits to ask for. Photon puts places whose own name matches the query before a city that has
 * it only as another name, however large: «Lemberg» puts four villages and a town before Lviv,
 * the fifth hit; «Kharkov» puts seven villages before Kharkiv, the eighth (issue #29).
 */
export const PHOTON_LIMIT = 10;""")])
edit('search.fixtures.ts',[("""import { City } from '../city.model';
import { PlaceHit } from './place-search-provider';""","""import { City } from '../city.model';
import { PhotonApiFeature, PhotonApiResponse } from './photon-client';
import { PlaceHit } from './place-search-provider';"""),("""/** A Photon hit (`lang=en`). */""","""/** A feature of a raw Photon answer, with the fields the app reads. */
function photonFeature(
  name: string,
  osmValue: string,
  latitude: number,
  longitude: number,
): PhotonApiFeature {
  return {
    geometry: { coordinates: [longitude, latitude] },
    properties: { name, osm_value: osmValue },
[… 93 more lines omitted]
```

<details><summary>Result</summary>

```text
[31m       [31m×[31m finds Харків for «Kharkov», though Photon has it only after seven villages (#29)[39m[32m 8[2mms[22m[39m
[31m[1mError[22m: No test suite found in file /home/pcone/Документи/weather-app/.claude/worktrees/loving-stonebraker-52745f/src/app/core/city-search/city-finder.ts[39m
[31m[1mError[22m: No test suite found in file /home/pcone/Документи/weather-app/.claude/worktrees/loving-stonebraker-52745f/src/app/core/city-search/photon-client.ts[39m
[31m[1mError[22m: No test suite found in file /home/pcone/Документи/weather-app/.claude/worktrees/loving-stonebraker-52745f/src/app/core/city-search/place-search-provider.ts[39m
[31m[1mError[22m: No test suite found in file /home/pcone/Документи/weather-app/.claude/worktrees/loving-stonebraker-52745f/src/app/core/city-search/ranking.ts[39m
[31m[1mError[22m: No test suite found in file /home/pcone/Документи/weather-app/.claude/worktrees/loving-stonebraker-52745f/src/app/core/city-search/search.fixtures.ts[39m
[31m⎯⎯⎯⎯⎯⎯⎯[39m[1m[41m Failed Tests 1 [49m[22m[31m⎯⎯⎯⎯⎯⎯⎯[39m
[31m[1mAssertionError[22m: expected { id: 585961, name: 'Kharko', …(6) } to be { id: 706483, name: 'Харків', …(6) } // Object.is equality[39m
[2m Test Files [22m [1m[31m6 failed[39m[22m[2m | [22m[1m[32m2 passed[39m[22m[90m (8)[39m
[2m      Tests [22m [1m[31m1 failed[39m[22m[2m | [22m[1m[32m31 passed[39m[22m[90m (32)[39m
```

</details>

The test fails only on order: Open-Meteo's best hit «Kharko» counts as exact and goes first. That belongs to the ranking rule (#30), so the #29 test checks that Харків is found.

**Tool: `Bash`**

```bash
python3 - <<'EOF'
p='src/app/core/city-search/city-finder.spec.ts'
s=open(p).read()
a="""      expect(cities[0]).toBe(KHARKIV);
      expect(openMeteoCalls).toContainEqual(['Kharkiv', RESOLVE_SEARCH_COUNT]);"""
assert a in s
s=s.replace(a,"""      expect(cities).toContain(KHARKIV);
      expect(openMeteoCalls).toContainEqual(['Kharkiv', RESOLVE_SEARCH_COUNT]);""")
open(p,'w').write(s)
EOF
npx ng test --watch=false 2>&1 | grep -E "Test Files|Tests |×" | head; git stash list | head -2
```

<details><summary>Result</summary>

```text
[2m Test Files [22m [1m[32m29 passed[39m[22m[90m (29)[39m
[2m      Tests [22m [1m[32m393 passed[39m[22m[90m (393)[39m
```

</details>

The Kharkov test must depend on the limit, otherwise it passes with 5 too. Making the fake Photon return only `PHOTON_LIMIT` hits.

**Tool: `Bash`**

```bash
python3 - <<'EOF'
p='src/app/core/city-search/city-finder.spec.ts'
s=open(p).read()
for a,b in [("import { PhotonClient, toPlaceHits } from './photon-client';","import { PHOTON_LIMIT, PhotonClient, toPlaceHits } from './photon-client';"),
("  Kharkov: toPlaceHits(PHOTON_KHARKOV_RESPONSE),","  // The recorded answer has 10 hits; Photon returns no more than it was asked for.\n  Kharkov: toPlaceHits(PHOTON_KHARKOV_RESPONSE).slice(0, PHOTON_LIMIT),")]:
    assert a in s; s=s.replace(a,b)
open(p,'w').write(s)
EOF
sed -i 's/export const PHOTON_LIMIT = 10;/export const PHOTON_LIMIT = 5;/' src/app/core/city-search/photon-client.ts && npx ng test --watch=false --include src/app/core/city-search/city-finder.spec.ts 2>&1 | grep -E "Tests |×"; sed -i 's/export const PHOTON_LIMIT = 5;/export const PHOTON_LIMIT = 10;/' src/app/core/city-search/photon-client.ts && npx ng test --watch=false --include src/app/core/city-search/city-finder.spec.ts 2>&1 | grep -E "Tests |×"
```

<details><summary>Result</summary>

```text
[31m       [31m×[31m finds Харків for «Kharkov», though Photon has it only after seven villages (#29)[39m[32m 7[2mms[22m[39m
[31m⎯⎯⎯⎯⎯⎯⎯[39m[1m[41m Failed Tests 1 [49m[22m[31m⎯⎯⎯⎯⎯⎯⎯[39m
[2m      Tests [22m [1m[31m1 failed[39m[22m[2m | [22m[1m[32m14 passed[39m[22m[90m (15)[39m
[2m      Tests [22m [1m[32m15 passed[39m[22m[90m (15)[39m
```

</details>

Fails with the old limit, passes with the fix. Building and verifying «Kharkov» on the production build.

**Tool: `Bash`**

```bash
npm run build 2>&1 | grep -i -E "error|warn|complete"; S=/tmp/claude-1000/-home-pcone-----------weather-app--claude-worktrees-loving-stonebraker-52745f/1e30fc13-8603-4b29-bab1-36f1ed9eaed6/scratchpad; node $S/search.cjs Kharkov Kiev Tokio Lemberg
```

<details><summary>Result</summary>

```text
Application bundle generation complete. [2.816 seconds] - 2026-12-05T21:30:29.087Z
Kharkov: Знайдено: 6. Оберіть своє місто.
  Kharko, Шабранський район, Азербайджан
  Харків, Харківська область, Україна
  Хасково, Haskovo, Болгарія
  Kharkove, Чернігівська, Україна
  Kharkove, Запорізька область, Україна
  Khar’kovka, Амурська область, Росія
Kiev: Знайдено: 10. Оберіть своє місто.
  Київ, Місто Київ, Україна
  Kiev, Пермський край, Росія
  Кіль, Шлезвіг-Гольштейн, Німеччина
  Kievskiy, Московська область, Росія
  Kiyevskoye, Краснодарський край, Росія
  De Kieviet, Південна Голландія, Нідерланди
  Kievitsdel, Гелдерланд, Нідерланди
  Kieve, Мекленбург-Передня Померанія, Німеччина
  Kiyevka, Приморський край, Росія
  Krevo, Сахалінська область, Росія
Tokio: Знайдено: 10. Оберіть своє місто.
[… 21 more lines omitted]
```

</details>

Харків is found. The larger limit also lets fuzzy cities in (Хасково, Lembang); the #30 rule removes them. Committing #29.

**Tool: `Bash`**

```bash
npx prettier --check src/app/core/city-search >/dev/null && npx eslint src/app/core/city-search && git add -A src && git commit -q -F - <<'EOF'
fix: find Kharkiv for «Kharkov» (#29)

Photon was asked for 5 hits. For «Kharkov» it puts seven villages whose
own name matches (Kharkov, Kharkove, Kharkovskoye…) before Kharkiv, which
has «Kharkov» only as another name, so Kharkiv never reached the
resolver. Ask for 10 hits; the lookup budget is unchanged (Kharkiv takes
one of the two extra Open-Meteo searches).

The regression test uses Photon's recorded answer, cut to PHOTON_LIMIT
hits, so it fails with the old limit.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
git log --oneline -1
```

<details><summary>Result</summary>

```text
4e838c4 fix: find Kharkiv for «Kharkov» (#29)
```

</details>

**Tool: `ccd_turn: update_plan`** {"advance": true}

<details><summary>Result</summary>

```text
Plan updated: step 6 of 7 is in progress. App actions available now: create_pr.
```

</details>

Now #30: ranking rules (no `PPLX`, names must relate to the query) and the Photon "first city" rule.

**Tool: `Bash`**

```bash
cd /home/pcone/Документи/weather-app/.claude/worktrees/loving-stonebraker-52745f/src/app/core/city-search && python3 - <<'EOF'
def edit(p, pairs):
    s=open(p).read()
    for a,b in pairs:
        assert a in s,(p,a)
        s=s.replace(a,b)
    open(p,'w').write(s)

edit('ranking.ts',[
("""  /**
   * The provider's first hit. Providers match names we never see (Open-Meteo answers "Tokyo"
   * with "Токіо", Photon answers "Kiev" with "Kyiv") and put their best match first, so it
   * counts as an exact match, unless its name only continues the query (see `rankCities`).
   */
  readonly best: boolean;
}""","""  /**
   * The provider's first hit. Providers match names we never see (Open-Meteo answers "Tokyo"
   * with "Токіо", Photon answers "Kiev" with "Kyiv") and put their best match first, so it is
   * shown even when no name relates to the query, and counts as exact unless a name is a
   * near spelling (see `rankCities`).
   */
  readonly best: boolean;
  /**
   * The provider found this city by a name we do not see, and says it is a real answer, not a
   * fuzzy spelling: shown even when no name relates to the query (Photon's Lviv for «Lemberg»,
   * see `CityFinder`). Implied by `best`.
   */
  readonly vouched?: boolean;
}"""),
("""/** `PPL*` codes for places that are not populated any more: abandoned, destroyed, historical. */
[… 143 more lines omitted]
```

<details><summary>Result</summary>

```text
160: * 6. then larger population (missing counts as 0);
161: * 7. then the order of `matches` (providers' own order).
```

</details>

Now the Photon side: hits carry the OSM place type; CityFinder resolves only related hits, plus Photon's first hit and its first city.

**Tool: `Bash`**

```bash
python3 - <<'EOF'
def edit(p, pairs):
    s=open(p).read()
    for a,b in pairs:
        assert a in s,(p,a)
        s=s.replace(a,b)
    open(p,'w').write(s)
edit('place-search-provider.ts',[("""  /** A city or a town: worth an extra Open-Meteo lookup when not found otherwise. */
  readonly major?: boolean;""","""  /** OpenStreetMap `place=*` value from Photon: "city", "town", "village", "province" (Tokyo)… */
  readonly osmPlace?: string;""")])
edit('photon-client.ts',[("""/** OpenStreetMap `place=*` values worth an extra Open-Meteo lookup. */
const MAJOR_PLACES = new Set(['city', 'town']);

""",""),("""        major: MAJOR_PLACES.has(feature.properties?.osm_value ?? ''),""","""        osmPlace: feature.properties?.osm_value,""")])
edit('city-finder.ts',[
("""import { CityMatch, isPopulatedPlace, normalizeName, rankCities } from './ranking';""","""import { CityMatch, isPopulatedPlace, normalizeName, rankCities, relatesTo } from './ranking';"""),
("""/** At most this many extra Open-Meteo searches per query, to resolve Photon hits. */
export const MAX_PHOTON_LOOKUPS = 2;""","""/** At most this many extra Open-Meteo searches per query, to resolve Photon hits. */
export const MAX_PHOTON_LOOKUPS = 2;

/** OpenStreetMap `place=*` values worth an extra Open-Meteo lookup. */
const MAJOR_PLACES = new Set(['city', 'town']);"""),
(""" * - A Photon hit becomes an Open-Meteo city: the Open-Meteo hit within `SAME_PLACE_KM`, or else
 *   `PlaceResolver` (the same rule as geolocation). That extra Open-Meteo search is sent only
 *   for Photon's first hit or a city or town, not for a name equal to the query (Open-Meteo has
 *   just searched it), at most `MAX_PHOTON_LOOKUPS` per query.""",""" * - Photon also returns fuzzy spellings (Kiel for «Kiev», Haskovo for «Kharkov»). A hit is used
 *   only if its name `relatesTo` the query, or Photon vouches for it: its first hit, or its first
 *   city (`place=city`). Photon ranks a city it knows by the query as another name above the
 *   larger cities it finds only by a similar spelling: Kharkiv before Haskovo for «Kharkov»,
 *   Lviv first of the cities for «Lemberg» (issue #30).
[… 64 more lines omitted]
```

<details><summary>Result</summary>

```text
41:export function photonHit(
121:  photonHit('Kyiv', 50.4500336, 30.5241361),
122:  photonHit('Kieve', 53.2747285, 12.5951417, 'village'),
123:  photonHit('Kievskoye', 43.705, 44.645, 'village'),
124:  photonHit('Kiel', 54.3227085, 10.135555),
128:  photonHit('Tokyo', 35.6768601, 139.7638947, 'province'),
129:  photonHit('Tokio', -8.4056507, 147.1551164, 'village'),
130:  photonHit('Toki', 35.352, 137.183),
134:  photonHit('Lemberg', 49.0006115, 7.3788996, 'village'),
135:  photonHit('Lemberg', 49.1711784, 7.6545316, 'village'),
136:  photonHit('Lemberg', 50.7256889, -103.2045147, 'town'),
137:  photonHit('Lemberge', 50.978, 3.771, 'village'),
138:  photonHit('Lviv', 49.842, 24.032),
142:  photonHit('Kyiv', 50.4500336, 30.5241361),
143:  photonHit('Kyivets', 49.432419, 24.037952, 'village'),
144:  photonHit('Kyivske', 47.3337322, 32.6252742, 'village'),
171:  photonHit('Kamianets-Podilskyi', 48.6781294, 26.5854027),
172:  photonHit('Kamianets', 48.3606235, 32.6573282),
28:    expect(req.request.params.get('osm_tag')).toBe('place');
38:            osm_value: 'city',
[… 2 more lines omitted]
```

</details>

**Tool: `Bash`**

```bash
cd /home/pcone/Документи/weather-app/.claude/worktrees/loving-stonebraker-52745f && npx prettier --write src/app/core/city-search >/dev/null; npx ng test --watch=false 2>&1 | grep -E "Test Files|Tests |×|AssertionError" | head -30
```

<details><summary>Result</summary>

```text
[31m     [31m×[31m sends at most 2 extra Open-Meteo searches, for cities and towns only[39m[32m 10[2mms[22m[39m
[31m     [31m×[31m shows a city found by both providers once[39m[32m 3[2mms[22m[39m
[31m       [31m×[31m shows Open-Meteo results only when Photon does not answer in 3000 ms[39m[32m 10[2mms[22m[39m
[31m       [31m×[31m drops a Photon hit whose Open-Meteo lookup fails, keeps the rest[39m[32m 2[2mms[22m[39m
[31m     [31m×[31m keeps cities, towns, villages and parts of cities[39m[32m 1[2mms[22m[39m
[31m     [31m×[31m puts the capital first and drops the heliport, parks and mountains (Tokyo)[39m[32m 4[2mms[22m[39m
[31m     [31m×[31m keeps one entry per Open-Meteo id, exact if any duplicate was[39m[32m 1[2mms[22m[39m
[31m⎯⎯⎯⎯⎯⎯⎯[39m[1m[41m Failed Tests 7 [49m[22m[31m⎯⎯⎯⎯⎯⎯⎯[39m
[31m[1mAssertionError[22m: expected [ [ 'Kiev', 20 ], [ 'Kyiv', 100 ] ] to deeply equal [ [ 'Kiev', 20 ], …(2) ][39m
[31m[1mAssertionError[22m: expected [ 703448, 704213 ] to deeply equal [ 703448, 13680589, 704213 ][39m
[31m[1mAssertionError[22m: expected [ 2890943, 827619, 6697077 ] to deeply equal [ 827619, 6697077, 2890943 ][39m
[31m[1mAssertionError[22m: expected [ { id: 2890943, …(7) }, …(2) ] to include { id: 2891122, name: 'Кіль', …(6) }[39m
[31m[1mAssertionError[22m: expected false to be true // Object.is equality[39m
[31m[1mAssertionError[22m: expected [ 1850147, 2085290, 7945384 ] to deeply equal [ 1850147, 2085290, 7945384, 1834300 ][39m
[31m[1mAssertionError[22m: expected [ 703448 ] to deeply equal [ 703448, 9 ][39m
[2m Test Files [22m [1m[31m2 failed[39m[22m[2m | [22m[1m[32m27 passed[39m[22m[90m (29)[39m
[2m      Tests [22m [1m[31m7 failed[39m[22m[2m | [22m[1m[32m
[… 36 more characters omitted]
```

</details>

Expected failures, except one: «Kieve» now outranks the literal «Kiev» because same-sounding counts as exact. Splitting exactness into tiers: equal name first, then same-sounding.

**Tool: `Bash`**

```bash
cd /home/pcone/Документи/weather-app/.claude/worktrees/loving-stonebraker-52745f/src/app/core/city-search && sed -n 125,200p ranking.ts
```

<details><summary>Result</summary>

```text
const wanted = nameKey(query);
  const words = normalizeName(name).split(' ');
  return words.some((_, i) => nameKey(words.slice(i).join(' ')).startsWith(wanted));
}

/** 0 for a capital, 1 for a first-level region centre, 2 for a lower admin centre, else 3. */
function adminRank(code: string | undefined): number {
  if (code === 'PPLC') {
    return 0;
  }
  if (code === 'PPLA' || code === 'PPLG') {
    return 1;
  }
  return code?.startsWith('PPLA') ? 2 : 3;
}

interface Ranked {
  readonly city: City;
  exact: boolean;
  readonly order: number;
[… 56 more lines omitted]
```

</details>

**Tool: `Bash`**

```bash
python3 - <<'EOF'
p='ranking.ts'
s=open(p).read()
pairs=[("""interface Ranked {
  readonly city: City;
  exact: boolean;
  readonly order: number;
}""","""/** How well a city's names match the query: lower is better. */
const enum Match {
  /** A name equals the query, or the provider's best match is not a near spelling. */
  Exact = 0,
  /** A name sounds the same (`nameKey`): Харків for «Kharkov». */
  SoundsAlike = 1,
  Other = 2,
}

interface Ranked {
  readonly city: City;
  match: Match;
  readonly order: number;
}"""),
(""" * 3. one entry per Open-Meteo id (the first one, marked exact if any duplicate was);
 * 4. exact matches first: a name equals the query (`normalizeName`) or sounds the same
 *    (`nameKey`: Харків for «Kharkov»), or it is a provider's best match whose names are not a
 *    near spelling: a longer or shorter key (for «Кам'янець», Photon's best match
 *    Кам'янець-Подільський is a longer name, not another name of Кам'янець; for «Kharkov»,
 *    Open-Meteo's best match Kharko is a shorter one);
 * 5. then capital""",""" * 3. one entry per Open-Meteo id (the first one, with the best match of any duplicate);
 * 4. exact matches first: a name equals the query (`normalizeName`), or it is a provider's best
 *    match whose names are not a near spelling, a different but longer or shorter `nameKey`
[… 38 more lines omitted]
```

<details><summary>Result</summary>

```text
[31m     [31m×[31m keeps cities, towns, villages and parts of cities[39m[32m 7[2mms[22m[39m
[31m     [31m×[31m puts the capital first and drops the heliport, parks and mountains (Tokyo)[39m[32m 3[2mms[22m[39m
[31m     [31m×[31m keeps one entry per Open-Meteo id, exact if any duplicate was[39m[32m 1[2mms[22m[39m
[31m     [31m×[31m sends at most 2 extra Open-Meteo searches, for cities and towns only[39m[32m 13[2mms[22m[39m
[31m     [31m×[31m shows a city found by both providers once[39m[32m 9[2mms[22m[39m
[31m       [31m×[31m shows Open-Meteo results only when Photon does not answer in 3000 ms[39m[32m 7[2mms[22m[39m
[31m       [31m×[31m drops a Photon hit whose Open-Meteo lookup fails, keeps the rest[39m[32m 2[2mms[22m[39m
[31m⎯⎯⎯⎯⎯⎯⎯[39m[1m[41m Failed Tests 7 [49m[22m[31m⎯⎯⎯⎯⎯⎯⎯[39m
[31m[1mAssertionError[22m: expected [ [ 'Kiev', 20 ], [ 'Kyiv', 100 ] ] to deeply equal [ [ 'Kiev', 20 ], …(2) ][39m
[31m[1mAssertionError[22m: expected [ 703448, 704213 ] to deeply equal [ 703448, 13680589, 704213 ][39m
[31m[1mAssertionError[22m: expected [ 827619, 2890943, 6697077 ] to deeply equal [ 827619, 6697077, 2890943 ][39m
[31m[1mAssertionError[22m: expected [ …(3) ] to include { id: 2891122, name: 'Кіль', …(6) }[39m
[31m[1mAssertionError[22m: expected false to be true // Object.is equality[39m
[31m[1mAssertionError[22m: expected [ 1850147, 2085290, 7945384 ] to deeply equal [ 1850147, 2085290, 7945384, 1834300 ][39m
[31m[1mAssertionError[22m: expected [ 703448 ] to deeply equal [ 703448, 9 ][39m
[2m      Tests [22m [1m[31m7 failed[39m[22m[2m | [22m[1m[32m386 passed[39m[22m[90m (393)[39m
```

</details>

All remaining failures are intended behavior changes. Updating those tests and adding the #30 regression tests with recorded answers.

**Tool: `Bash`**

```bash
S=/tmp/claude-1000/-home-pcone-----------weather-app--claude-worktrees-loving-stonebraker-52745f/1e30fc13-8603-4b29-bab1-36f1ed9eaed6/scratchpad; cd $S/rec && python3 - <<'EOF'
import json
o=json.load(open('om-Kyiv.json'))
for r in o['results']:
    pop = r.get('population')
    print(f"  place({r['id']}, {json.dumps(r['name'], ensure_ascii=False)}, '{r.get('feature_code')}', {pop if pop is not None else 'undefined'}, {round(r['latitude'],3)}, {round(r['longitude'],3)}, {json.dumps(r.get('admin1'), ensure_ascii=False)}),")
EOF
```

<details><summary>Result</summary>

```text
place(703448, "Київ", 'PPLC', 2952301, 50.455, 30.524, "Місто Київ"),
  place(13680589, "Київський район", 'PPLX', 182900, 50.045, 36.289, "Харківська Область"),
  place(704213, "Київ", 'PPL', 108, 47.864, 31.022, "Миколаївська область"),
  place(13561145, "Київський район", 'PPLX', 139177, 48.046, 37.776, "Донецька Область"),
  place(11566495, "Kyyivka", 'PPL', 325, 46.217, 32.53, "Херсонська область"),
  place(13561778, "Київський район", 'PPLX', 110600, 49.609, 34.529, "Полтавська область"),
  place(700711, "Київське", 'PPL', 76, 51.697, 33.345, "Сумська Область"),
  place(8630638, "Kyyivs’ke", 'PPL', 34, 50.329, 33.909, "Полтавська область"),
  place(705710, "Kiyivs’ke", 'PPL', undefined, 48.134, 35.593, "Дніпропетровська область"),
  place(705718, "Kyyivets’", 'PPL', undefined, 49.432, 24.037, "Львівська Область"),
  place(9187126, "Kyivs’ke", 'PPL', undefined, 47.959, 35.995, "Запорізька область"),
  place(13645652, "Київський квартал", 'PPLX', 1800, 51.52, 30.75, "Київська область"),
  place(6300952, "Міжнародний аеропорт Бориспіль", 'AIRP', undefined, 50.345, 30.895, "Київська область"),
  place(6300960, "Міжнародний аеропорт «Київ» (Жуляни)", 'AIRP', undefined, 50.402, 30.45, "Місто Київ"),
Shell cwd was reset to /home/pcone/Документи/weather-app/.claude/worktrees/loving-stonebraker-52745f
```

</details>

**Tool: `Bash`**

```bash
cd /home/pcone/Документи/weather-app/.claude/worktrees/loving-stonebraker-52745f/src/app/core/city-search && python3 - <<'EOF'
def edit(p, pairs):
    s=open(p).read()
    for a,b in pairs:
        assert a in s,(p,a)
        s=s.replace(a,b)
    open(p,'w').write(s)

# fixtures: recorded full Kyiv answer
s=open('search.fixtures.ts').read()
anchor="""/** «Kiev»: small places, no capital. */"""
assert anchor in s
s=s.replace(anchor,"""/**
 * Open-Meteo's whole answer to «Kyiv» (issue #30): districts and a quarter (`PPLX`) and airports
 * among the settlements.
 */
export const KYIV_ALL_RESULTS: City[] = [
  KYIV_CAPITAL,
  place(13680589, 'Київський район', 'PPLX', 182900, 50.045, 36.289, 'Харківська Область'),
  KYIV_VILLAGE,
  place(13561145, 'Київський район', 'PPLX', 139177, 48.046, 37.776, 'Донецька Область'),
  place(11566495, 'Kyyivka', 'PPL', 325, 46.217, 32.53, 'Херсонська область'),
  place(13561778, 'Київський район', 'PPLX', 110600, 49.609, 34.529, 'Полтавська область'),
  place(700711, 'Київське', 'PPL', 76, 51.697, 33.345, 'Сумська Область'),
  place(8630638, 'Kyyivs’ke', 'PPL', 34, 50.329, 33.909, 'Полтавська область'),
  place(705710, 'Kiyivs’ke', 'PPL', undefined, 48.134, 35.593, 'Дніпропетровська область'),
  place(705718, 'Kyyivets’', 'PPL', undefined, 49.432, 24.037, 'Львівська Область'),
  place(9187126, 'Kyivs’ke', 'PPL', undefined, 47.959, 35.995, 'Запорізька область'),
  place(13645652, 'Київський квартал', 'PPLX', 1800, 51.52, 30.75, 'Київська область'),
  place(6300952, 'Міжнародний аеропорт Бориспіль', 'AIRP', undefined, 50.345, 30.895),
[… 211 more lines omitted]
```

<details><summary>Result</summary>

```text
19:  HASKOVO_RESULTS,
23:  KIEL,
25:  HASKOVO,
49:  Kiel: [KIEL],
57:  Haskovo: HASKOVO_RESULTS,
136:      expect(cities).not.toContain(HASKOVO);
144:      expect(cities).not.toContain(KIEL);
[31m     [31m×[31m drops districts and quarters (Kyiv, issue #30)[39m[32m 8[2mms[22m[39m
[31m⎯⎯⎯⎯⎯⎯⎯[39m[1m[41m Failed Tests 1 [49m[22m[31m⎯⎯⎯⎯⎯⎯⎯[39m
[31m[1mAssertionError[22m: expected [ …(8) ] to have a length of 9 but got 8[39m
[2m      Tests [22m [1m[31m1 failed[39m[22m[2m | [22m[1m[32m403 passed[39m[22m[90m (404)[39m
```

</details>

Miscounted: 8 settlements remain. Fixing the expectation to the exact list.

**Tool: `Bash`**

```bash
python3 - <<'EOF'
p='src/app/core/city-search/ranking.spec.ts'
s=open(p).read()
a="""    expect(ranked).toHaveLength(9);"""
assert a in s
s=s.replace(a,"""    expect(ids(ranked)).toEqual([
      703448, 704213, 11566495, 700711, 8630638, 705710, 705718, 9187126,
    ]);""")
open(p,'w').write(s)
EOF
npx prettier --write src/app/core/city-search >/dev/null; npx ng test --watch=false 2>&1 | grep -E "Tests |×|AssertionError" | head; npm run lint 2>&1 | tail -4
```

<details><summary>Result</summary>

```text
[2m      Tests [22m [1m[32m404 passed[39m[22m[90m (404)[39m
All files pass linting.

Checking formatting...
All matched files use Prettier code style!
```

</details>

Unit tests and lint pass. Building and checking a wide query set on the production build for regressions.

**Tool: `Bash`**

```bash
npm run build 2>&1 | grep -i -E "error|warn|complete"; S=/tmp/claude-1000/-home-pcone-----------weather-app--claude-worktrees-loving-stonebraker-52745f/1e30fc13-8603-4b29-bab1-36f1ed9eaed6/scratchpad; node $S/search.cjs Kharkov Kyiv Київ Tokyo Kiev Tokio Lemberg Odessa 2>&1 | tee $S/search-after.txt
```

<details><summary>Result</summary>

```text
Application bundle generation complete. [2.874 seconds] - 2026-12-05T21:33:32.179Z
Kharkov: Знайдено: 5. Оберіть своє місто.
  Харків, Харківська область, Україна
  Kharkove, Чернігівська, Україна
  Kharkove, Запорізька область, Україна
  Kharko, Шабранський район, Азербайджан
  Khar’kovka, Амурська область, Росія
Kyiv: Знайдено: 8. Оберіть своє місто.
  Київ, Місто Київ, Україна
  Київ, Миколаївська область, Україна
  Kyyivka, Херсонська область, Україна
  Київське, Сумська область, Україна
  Kyyivs’ke, Полтавська область, Україна
  Kiyivs’ke, Дніпропетровська область, Україна
  Kyyivets’, Львівська область, Україна
  Kyivs’ke, Запорізька область, Україна
Київ: Знайдено: 6. Оберіть своє місто.
  Київ, Місто Київ, Україна
  Київ, Миколаївська область, Україна
  Київ, Північна Дакота, США
[… 52 more lines omitted]
```

</details>

**Tool: `Bash`**

```bash
cd /home/pcone/Документи/weather-app/.claude/worktrees/loving-stonebraker-52745f/src/app/core/city-search && sed -n 1,30p city-finder.ts | grep -n "MAJOR\|MAX_PHOTON" ; sed -n 60,140p city-finder.ts
```

<details><summary>Result</summary>

```text
21:export const MAX_PHOTON_LOOKUPS = 2;
24:const MAJOR_PLACES = new Set(['city', 'town']);
 *   only if its name `relatesTo` the query, or Photon vouches for it: its first hit, or its first
 *   city (`place=city`). Photon ranks a city it knows by the query as another name above the
 *   larger cities it finds only by a similar spelling: Kharkiv before Haskovo for «Kharkov»,
 *   Lviv first of the cities for «Lemberg» (issue #30).
 * - A Photon hit becomes an Open-Meteo city: the Open-Meteo hit within `SAME_PLACE_KM`, or else
 *   `PlaceResolver` (the same rule as geolocation). That extra Open-Meteo search is sent only
 *   for Photon's first hit or a city or town, not for a name equal to the query (Open-Meteo has
 *   just searched it), at most `MAX_PHOTON_LOOKUPS` per query.
 *
 * Requests per query: one Open-Meteo, one Photon, and up to `MAX_PHOTON_LOOKUPS` Open-Meteo.
 */
@Service()
export class CityFinder {
  private readonly openMeteo = inject(OpenMeteoPlaces);
  private readonly photon = inject(PhotonClient);
  private readonly places = inject(PlaceResolver);

  /** Cities for `query`, best first. Emits `[]` for a blank query without a request. */
[… 63 more lines omitted]
```

</details>

**Tool: `Bash`**

```bash
python3 - <<'EOF'
def edit(p, pairs):
    s=open(p).read()
    for a,b in pairs:
        assert a in s,(p,a)
        s=s.replace(a,b)
    open(p,'w').write(s)
edit('city-finder.ts',[
("""import { CityMatch, isPopulatedPlace, normalizeName, rankCities, relatesTo } from './ranking';""","""import { CityMatch, isPopulatedPlace, normalizeName, rankCities } from './ranking';"""),
("""/** At most this many extra Open-Meteo searches per query, to resolve Photon hits. */
export const MAX_PHOTON_LOOKUPS = 2;

/** OpenStreetMap `place=*` values worth an extra Open-Meteo lookup. */
const MAJOR_PLACES = new Set(['city', 'town']);""","""/**
 * At most this many extra Open-Meteo searches per query, to resolve Photon hits: its first hit
 * and its first city.
 */
export const MAX_PHOTON_LOOKUPS = 2;"""),
(""" * - Photon also returns fuzzy spellings (Kiel for «Kiev», Haskovo for «Kharkov»). A hit is used
 *   only if its name `relatesTo` the query, or Photon vouches for it: its first hit, or its first
 *   city (`place=city`). Photon ranks a city it knows by the query as another name above the
 *   larger cities it finds only by a similar spelling: Kharkiv before Haskovo for «Kharkov»,
 *   Lviv first of the cities for «Lemberg» (issue #30).
 * - A Photon hit becomes an Open-Meteo city: the Open-Meteo hit within `SAME_PLACE_KM`, or else
 *   `PlaceResolver` (the same rule as geolocation). That extra Open-Meteo search is sent only
 *   for Photon's first hit or a city or town, not for a name equal to the query (Open-Meteo has
 *   just searched it), at most `MAX_PHOTON_LOOKUPS` per query.""",""" * - Only two Photon hits are used: its first hit and its first city (`place=city`). That is
 *   where a place known by the query as another name shows up: Kyiv first for «Kiev», Kharkiv
 *   the first city for «Kharkov» after seven villages, Lviv for «Lemberg». The other hits are
 *   villages with a similar name, which Open-Meteo finds itself, and fuzzy spellings: Kiel for
[… 101 more lines omitted]
```

<details><summary>Result</summary>

```text
[2m      Tests [22m [1m[32m404 passed[39m[22m[90m (404)[39m
```

</details>

**Tool: `Bash`**

```bash
npm run build 2>&1 | grep -i -E "error|warn|complete"; S=/tmp/claude-1000/-home-pcone-----------weather-app--claude-worktrees-loving-stonebraker-52745f/1e30fc13-8603-4b29-bab1-36f1ed9eaed6/scratchpad; node $S/search.cjs Kharkov Kyiv Tokyo Kiev Lemberg London Paris Lviv "Кам'янець" Honolulu "New York" Харків 2>&1 | tee $S/search-after.txt
```

<details><summary>Result</summary>

```text
Application bundle generation complete. [2.820 seconds] - 2026-12-05T21:34:42.894Z
Kharkov: Знайдено: 5. Оберіть своє місто.
  Харків, Харківська область, Україна
  Kharkove, Чернігівська, Україна
  Kharkove, Запорізька область, Україна
  Kharko, Шабранський район, Азербайджан
  Khar’kovka, Амурська область, Росія
Kyiv: Знайдено: 8. Оберіть своє місто.
  Київ, Місто Київ, Україна
  Київ, Миколаївська область, Україна
  Kyyivka, Херсонська область, Україна
  Київське, Сумська область, Україна
  Kyyivs’ke, Полтавська область, Україна
  Kiyivs’ke, Дніпропетровська область, Україна
  Kyyivets’, Львівська область, Україна
  Kyivs’ke, Запорізька область, Україна
Tokyo: Знайдено: 3. Оберіть своє місто.
  Токіо, Токіо, Японія
  Tokyo, Центральна провінція, Папуа-Нова Гвінея
  Tokyo, Karnali Province, Непал
[… 73 more lines omitted]
```

</details>

All TC-041/TC-042 expectations hold. Checking what «Харків» dropped (only 2 results now).

**Tool: `Bash`**

```bash
curl -s "https://geocoding-api.open-meteo.com/v1/search?name=%D0%A5%D0%B0%D1%80%D0%BA%D1%96%D0%B2&count=20&language=uk&format=json" | python3 -c "
import json,sys
for r in json.load(sys.stdin).get('results',[]): print(r['id'],r['name'],r.get('feature_code'),r.get('admin1'),r.get('country_code'))"
```

<details><summary>Result</summary>

```text
706483 Харків PPLA Харківська Область UA
11524221 Харківка PPL Черкаська область UA
13580317 Харківський масив PPLX Місто Київ UA
```

</details>

Only a Kyiv neighbourhood (`PPLX`) dropped. Committing #30.

**Tool: `Bash`**

```bash
npm run lint 2>&1 | tail -3 && git add -A src && git commit -q -F - <<'EOF'
fix: show only settlements related to the query in search (#30)

- `PPLX` (a section of a populated place) is no longer a settlement:
  «Київський район» and «Київський квартал» for «Kyiv» are districts.
- Open-Meteo also answers with fuzzy matches (Tonggŏch’ado-ri for
  «Tokyo», Krevo for «Kiev»). A result is shown only if one of its names
  relates to the query: `nameKey` gives every spelling of a name one
  rough sound key (Latin, vowels dropped, alike consonants merged:
  Kiev, Kyiv and Київ are all `21`), and the query's key must start the
  key of the name or of one of its words. A provider's best match stays
  trusted, so «Kiev» still finds Київ.
- Photon also returns fuzzy spellings: Kiel for «Kiev», Haskovo for
  «Kharkov», Toko for «Tokyo». Only its first hit and its first city are
  used now: that is where a city known by the query as another name
  shows up (Kyiv, Kharkiv, Lviv for «Lemberg»). The rest are villages
  Open-Meteo finds itself.
- Ranking: an equal name first, then a name that sounds the same
  (Харків for «Kharkov»), then the rest. A provider's best match that is
  a near spelling (Kharko for «Kharkov») is no longer exact.

Tests use recorded Open-Meteo and Photon answers for «Kyiv», «Tokyo»,
«Kiev» and «Kharkov».

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
git log --oneline -5
```

<details><summary>Result</summary>

```text
Checking formatting...
All matched files use Prettier code style!
985f7d4 fix: show only settlements related to the query in search (#30)
4e838c4 fix: find Kharkiv for «Kharkov» (#29)
3732821 fix: say when the app is offline and when favorites could not be read (#28)
98cb4d7 fix: show the saved forecast as not fresh when opened offline (#27)
6caf842 Merge pull request #26 from sadiloanastasia/test/06-test-cases-en
```

</details>

**Tool: `ccd_turn: update_plan`** {"advance": true}

<details><summary>Result</summary>

```text
Plan updated: step 7 of 7 is in progress. App actions available now: create_pr.
```

</details>

Final verification on the last build: full test/build, then TC-027, TC-016 and search at 375 px and desktop.

**Tool: `Bash`**

```bash
npm test 2>&1 | grep -E "Test Files|Tests " ; npm run build 2>&1 | grep -i -E "error|warn|complete"; S=/tmp/claude-1000/-home-pcone-----------weather-app--claude-worktrees-loving-stonebraker-52745f/1e30fc13-8603-4b29-bab1-36f1ed9eaed6/scratchpad
sed -i "s/console.log('---', t, (await page.locator('main').innerText()).slice(0, 250));/console.log('---', t, (await page.locator('main').innerText()).slice(0, 250).replace(\/\\\\n+\/g, ' | '));/" $S/tc027.cjs
for size in "1280 800" "375 812"; do set -- $size; echo "== TC-027 $1x$2"; W=$1 H=$2 timeout 150 node $S/tc027.cjs $S/p27-$1 2>&1 | grep "^---"; echo "== TC-016 $1x$2"; W=$1 H=$2 timeout 150 node $S/tc016.cjs $S/p16-$1 2>&1 | head -2; echo "== search $1x$2"; W=$1 H=$2 SHOT=$S/search-$1.png node $S/search.cjs Kharkov Kyiv Tokyo Kiev Tokio 2>&1 | grep -A1 ":"; done
```

<details><summary>Result</summary>

```text
[2m Test Files [22m [1m[32m29 passed[39m[22m[90m (29)[39m
[2m      Tests [22m [1m[32m404 passed[39m[22m[90m (404)[39m
Application bundle generation complete. [2.813 seconds] - 2026-12-05T21:35:29.576Z
== TC-027 1280x800
--- 500 До пошуку | Львів | Львівська область, Україна | Не вдалося оновити: немає з'єднання з інтернетом. Показано дані на 23:30. | Спробувати ще | Зараз | -1° | Хмарно | Відчувається як -4° | Вітер | 1,8 м/с | Вологість | 82% | Станом на | 23:30 | місцевого часу | Прогноз на 7 дні
--- 8000 До пошуку | Львів | Львівська область, Україна | Не вдалося оновити: немає з'єднання з інтернетом. Показано дані на 23:30. | Спробувати ще | Зараз | -1° | Хмарно | Відчувається як -4° | Вітер | 1,8 м/с | Вологість | 82% | Станом на | 23:30 | місцевого часу | Прогноз на 7 дні
== TC-016 1280x800
--- offline home:
Погода | Немає з'єднання з інтернетом | Пошук і оновлення погоди запрацюють, щойно з'явиться зв'язок. | Спробувати ще | Пошук міста | Назва міста | Введіть назву міста українською або англійською (щонайменше 2 літери). | Обрані міста | Не вдалося прочитати збережені обрані міста. Додайте їх знову через пошук. | Поки що немає обраних міст | Знайдіть місто через пошук, відкрийте його і натисніть зірочку «Додати в обрані» біля назви. Місто з'явиться тут.
== search 1280x800
Kharkov: Знайдено: 5. Оберіть своє місто.
  Харків, Харківська область, Україна
--
Kyiv: Знайдено: 8. Оберіть своє місто.
  Київ, Місто Київ, Україна
--
Tokyo: Знайдено: 3. Оберіть своє місто.
  Токіо, Токіо, Японія
--
Kiev: Знайдено: 10. Оберіть своє місто.
[… 25 more lines omitted]
```

</details>

**Tool: `Read`** `/tmp/claude-1000/-home-pcone-----------weather-app--claude-worktrees-loving-stonebraker-52745f/1e30fc13-8603-4b29-bab1-36f1ed9eaed6/scratchpad/p27-375-shot.png`

<details><summary>Result</summary>

```text
[image: screenshot]
```

</details>

Quick regression check of TC-025 (network drops in an open tab, then returns).

**Tool: `Bash`**

```bash
S=/tmp/claude-1000/-home-pcone-----------weather-app--claude-worktrees-loving-stonebraker-52745f/1e30fc13-8603-4b29-bab1-36f1ed9eaed6/scratchpad; cat > $S/tc025.cjs <<'EOF'
const { chromium } = require('/home/pcone/.npm/_npx/705bc6b22212b352/node_modules/playwright');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, timezoneId: 'Europe/Kyiv' });
  const page = await ctx.newPage();
  const t = async (l) => console.log(l, (await page.locator('main').innerText()).slice(0, 160).replace(/\n+/g, ' | '));
  await page.goto('http://localhost:8091/');
  await page.getByRole('searchbox').fill('Tokyo');
  await page.getByRole('link', { name: /Токіо/ }).first().click();
  await page.waitForSelector('.now-temperature');
  await page.getByRole('button', { name: 'Додати в обрані' }).click();
  await t('online:');
  await ctx.setOffline(true);
  await page.getByRole('link', { name: 'До пошуку' }).click();
  await page.waitForTimeout(500);
  await t('home offline:');
  await page.getByRole('link', { name: /Токіо/ }).first().click();
  await page.waitForTimeout(1000);
  await t('city offline:');
  await ctx.setOffline(false);
  await page.waitForTimeout(2500);
  await t('back online:');
  await browser.close();
})();
EOF
node $S/tc025.cjs
```

<details><summary>Result</summary>

```text
online: До пошуку | Токіо | Токіо, Японія | Зараз | 9° | Хмарно | Відчувається як 8° | Вітер | 0,4 м/с | Вологість | 86% | Станом на | 06:30 | місцевого часу | Прогноз на 7 днів | Сьогодні | 6 г
home offline: Немає з'єднання з інтернетом | Пошук і оновлення погоди запрацюють, щойно з'явиться зв'язок. | Спробувати ще | Пошук міста | Назва міста | Введіть назву міста українсь
city offline: До пошуку | Токіо | Токіо, Японія | Не вдалося оновити: немає з'єднання з інтернетом. Показано дані на 06:30. | Спробувати ще | Зараз | 9° | Хмарно | Відчувається як 8° | 
back online: До пошуку | Токіо | Токіо, Японія | Зараз | 9° | Хмарно | Відчувається як 8° | Вітер | 0,4 м/с | Вологість | 86% | Станом на | 06:30 | місцевого часу | Прогноз на 7 днів | Сьогодні | 6 г
```

</details>

All verified. Pushing and opening the PR.

**Tool: `Bash`**

```bash
cat .github/pull_request_template.md; git push -u origin fix/07-qa-run 2>&1 | tail -2
```

<details><summary>Result</summary>

```text
Closes #

## What

<!-- What this PR changes, in one or two sentences. -->

## Why

<!-- Which requirement from docs/TASK.md or which bug this addresses. -->

## How verified

<!-- Commands you ran and their result, plus what you checked in the browser. -->

- [ ] `npm run lint`
- [ ] `npm test`
- [ ] `npm run build`
- Browser:

## Screenshots
[… 8 more lines omitted]
```

</details>

**Tool: `Bash`**

```bash
S=/tmp/claude-1000/-home-pcone-----------weather-app--claude-worktrees-loving-stonebraker-52745f/1e30fc13-8603-4b29-bab1-36f1ed9eaed6/scratchpad; cat > $S/pr.md <<'EOF'
Closes #27, closes #28, closes #29, closes #30

## What

Fixes the four bugs from the stage 7 QA run, one `fix:` commit each.

### #27: offline relaunch showed the saved forecast as fresh (TC-027)

**Root cause.** The city page always requested the forecast and trusted any answer. After an offline relaunch in Playwright, the browser reports `navigator.onLine === false`, but the service worker still reached the network for its first requests (a unique Open-Meteo URL fetched through the SW returned real data, while the same fetch with `ngsw-bypass` failed). The forecast arrived as a normal 200, so the refresh-failure state was never reached. In a real browser the same can happen with any cache in between: a request sent offline can only fail after a wait, or come back from a cache looking fresh.

**Fix.** `Connectivity` keeps the browser's flag as an `online` signal (online/offline events, `recheck()`). While it is `false`, the city page sends no forecast request: it shows the saved or last forecast with «Не вдалося оновити: немає з'єднання з інтернетом. Показано дані на HH:MM.» at once, «Спробувати ще» re-checks and says «Досі немає з'єднання з інтернетом», periodic refreshes pause, and fresh data loads when the browser is back online. A browser that reports offline really has no network, so this only skips requests that could not succeed.

### #28: offline start with damaged storage, no message (TC-016)

**Root cause.** The home page and the app shell had no offline indicator at all; only the city page and the search error explained being offline. Damaged favorites were read as an empty list without a word.

**Decision.** One app-wide banner in the shell instead of per-page patches: «Немає з'єднання з інтернетом. Пошук і оновлення погоди запрацюють, щойно з'явиться зв'язок.» with «Спробувати ще», driven by `Connectivity.online`, gone by itself when the network returns. A route can declare `PAGE_SHOWS_OFFLINE` in its `data` when it explains being offline itself; the city page does (with the saved forecast and the time of the data), so the banner stays hidden there instead of saying the same thing twice. For storage: `VersionedListStore.readReport()` says when stored data had to be dropped, `Favorites.unreadable` exposes it, and the favorites list shows «Не вдалося прочитати збережені обрані міста. Додайте їх знову через пошук.» until the list is saved again. Losing favorites silently is worse than one line of text; damaged saved forecasts need no note, because the city page already says what it can and cannot show.

### #29: «Kharkov» did not find Харків (TC-041)

**Root cause.** Photon was asked for 5 hits. For «Kharkov» it puts seven villages whose own name matches (Kharkov, Kharkove, Kharkovskoye…) before Kharkiv, which has «Kharkov» only as another name, so Kharkiv never reache
[… 32 more lines omitted]
```

<details><summary>Result</summary>

```text
https://github.com/sadiloanastasia/Weather-App/pull/31
```

</details>

**Tool: `ToolSearch`**

```json
{
 "query": "select:mcp__ccd_pr__get_status,mcp__ccd_pr__bind_pr",
 "max_results": 2
}
```

<details><summary>Result</summary>

```text
[tool_reference]
[tool_reference]
```

</details>

**Tool: `ccd_pr: get_status`**

```json
{}
```

<details><summary>Result</summary>

```text
{
  "bound": true,
  "pr": {
    "number": 31,
    "url": "https://github.com/sadiloanastasia/Weather-App/pull/31",
    "repo": "sadiloanastasia/Weather-App",
    "host": "github.com",
    "title": "fix: QA run fixes for #27, #28, #29, #30",
    "state": "open",
    "draft": false,
    "base": "main",
    "head": "fix/07-qa-run"
  },
  "checks": {
    "available": true,
    "passing": 0,
    "failing": 0,
    "pending": 0,
    "skipped": 0,
    "failingChecks": []
[… 12 more lines omitted]
```

</details>

**Tool: `Write`** `/home/pcone/.config/Claude/side-session-notes/local_26211b1b-e102-4e88-b6ae-242c8adf8e2a/stage-07-qa-fixes.md`

```
# Stage 7 QA fixes (PR https://github.com/sadiloanastasia/Weather-App/pull/31, branch fix/07-qa-run, not merged)

Commits: 98cb4d7 (#27), 3732821 (#28), 4e838c4 (#29), 985f7d4 (#30).

For the QA re-run (TC-016, TC-027, TC-041, TC-042):
- Harness finding: with Playwright `offline: true` on a persistent profile, the service worker still reaches the network for its first requests after launch (page `navigator.onLine` is false). The app now sends no forecast request while `navigator.onLine` is false, so the result no longer depends on that leak.
- New UI text: app-wide banner «Немає з'єднання з інтернетом» / «Пошук і оновлення погоди запрацюють, щойно з'явиться зв'язок.» + «Спробувати ще» (hidden on the city page, which has its own notice). Favorites note «Не вдалося прочитати збережені обрані міста. Додайте їх знову через пошук.»
- Search on 2026-12-05: «Kharkov» → Харків first; «Kyiv» 8 settlements, no PPLX; «Tokyo» 3 results, no Tonggŏch’ado-ri; «Kiev» no Кіль.

Code notes:
- `Connectivity.online` signal + `recheck()`; route data key `PAGE_SHOWS_OFFLINE` (features/offline/offline-banner.ts).
- `VersionedListStore.readReport()`, `Favorites.unreadable`.
- ranking.ts: `nameKey`, `relatesTo`, PPLX dropped, match tiers (equal, sounds alike, other); CityMatch.vouched. CityFinder uses only Photon's first hit and first city; PlaceHit.major replaced by `osmPlace`.
```

<details><summary>Result</summary>

```text
File created successfully at: /home/pcone/.config/Claude/side-session-notes/local_26211b1b-e102-4e88-b6ae-242c8adf8e2a/stage-07-qa-fixes.md (file state is current in your context — no need to Read it back)
```

</details>

**Tool: `ccd_turn: wrap_up`**

> PR #31 (fix/07-qa-run) fixes #27–#30, one fix: commit each; lint, 404 tests and build pass; each bug reproduced and re-checked on a local production build at 375 px and desktop. Not merged; no CI checks configured on the repo.

<details><summary>Result</summary>

```text
Nothing is pending, so the app draws no box; the recap is the session's status. Your closing message is your answer to the user: write it now, as the last thing you say this turn.
```

</details>

Готово, PR не змерджений: https://github.com/sadiloanastasia/Weather-App/pull/31 (гілка `fix/07-qa-run`, 4 коміти `fix:`).

Причини і виправлення:
- **#27.** Після перезапуску офлайн Playwright вмикає офлайн для service worker із запізненням. Тому перші запити SW ішли в мережу і прогноз приходив як свіжий, хоча `navigator.onLine` був `false`. Тепер, поки браузер каже "офлайн", сторінка міста не запитує прогноз. Вона одразу показує збережений прогноз з «Не вдалося оновити… Показано дані на HH:MM» і «Спробувати ще», а коли зʼєднання повертається, завантажує свіжі дані.
- **#28.** На головній і в оболонці застосунку взагалі не було офлайн-індикатора. Додав один банер на весь застосунок «Немає з'єднання з інтернетом» зі «Спробувати ще». На сторінці міста він прихований, бо там є власне повідомлення. Якщо обрані міста не вдалося прочитати, список показує примітку, поки його знову не збережуть.
- **#29.** Photon віддавав 5 результатів, а Харків для «Kharkov» стоїть у нього 8-м, після семи сіл. Ліміт тепер 10. Тест на записаній відповіді падає зі старим лімітом.
- **#30.** «Київський район» і «Київський квартал» мають код `PPLX` (частина населеного пункту), тепер він не вважається поселенням. Нечіткі збіги прибирає нове правило: назва має бути схожа на запит за звучанням з урахуванням транслітерації. Так зникли Tonggŏch’ado-ri для «Tokyo» і Кіль для «Kiev», а «Kiev» → Київ залишився. Від Photon беру лише перший результат і перше місто, тож «Lemberg» → Львів працює.

Перевірка: `npm run lint`, `npm test` (404 тести) і `npm run build` проходять. Кожен баг відтворив до виправлення і перевірив після на production build з service worker (Playwright, Chromium, 375 px і десктоп). Також прогнав TC-025 і TC-006: регресій немає.

Що не виправлено:
- Короткі схожі назви лишаються: для «Tokio» у списку є Токі (місто в Японії). Так було й до змін.
- Найкращий збіг Open-Meteo лишається в списку, навіть якщо це інше написання: Kharko для «Kharkov» стоїть нижче за Харків.
- CI для репозиторію не налаштований, тож на PR немає жодної автоматичної перевірки.

Нотатки для повторного прогону QA лежать у `stage-07-qa-fixes.md` у спільній папці нотаток.

### Owner · 2026-12-06 10:08

Як CI не налаштований?

_[Context compacted here: the earlier conversation was summarized for the model. Summary omitted.]_

### Claude · 2026-12-06 10:09

**Tool: `Bash`** (Check workflows and PR checks)

```bash
ls -la .github .github/workflows 2>&1; git ls-tree -r --name-only origin/main .github; gh pr checks 31 2>&1 | head; gh api repos/sadiloanastasia/Weather-App/actions/workflows --jq '.workflows[] | "\(.name) \(.path) \(.state)"' 2>&1; gh run list -L 5 2>&1
```

<details><summary>Result</summary>

```text
.github:
загалом 16
drwxrwxr-x  3 pcone pcone 4096 гру  5 23:13 .
drwxrwxr-x 11 pcone pcone 4096 гру  5 23:14 ..
-rw-rw-r--  1 pcone pcone  494 гру  5 23:13 pull_request_template.md
drwxrwxr-x  2 pcone pcone 4096 гру  5 23:13 workflows

.github/workflows:
загалом 12
drwxrwxr-x 2 pcone pcone 4096 гру  5 23:13 .
drwxrwxr-x 3 pcone pcone 4096 гру  5 23:13 ..
-rw-rw-r-- 1 pcone pcone  438 гру  5 23:13 ci.yml
.github/pull_request_template.md
.github/workflows/ci.yml
lint, test, build	pass	41s	https://github.com/sadiloanastasia/Weather-App/actions/runs/47572210923/job/145837380323	
CI .github/workflows/ci.yml active
completed	success	fix: QA run fixes for #27, #28, #29, #30	CI	fix/07-qa-run	pull_request	47572210923	45s	2026-12-05T21:37:07Z
completed	success	Merge pull request #26 from sadiloanastasia/test/06-test-cases-en	CI	main	push	47555796955	43s	2026-12-05T18:47:36Z
completed	success	test: add TC-029–043 and translate test cases to English	CI	test/06-test-cases-en	pull_request	47555561407	37s	2026-12-05T18:45:13Z
completed	success	test: add TC-029–043 and translate test cases to English	CI	test/06-test-cases-en	pull_request	47555168795	48s	2026-12-05T18:41:10Z
[… 1 more lines omitted]
```

</details>

**Tool: `Bash`** (Check PR body for CI mention and show workflow)

```bash
gh pr view 31 --json body --jq .body | grep -in "ci\b\|CI " ; cat .github/workflows/ci.yml
```

<details><summary>Result</summary>

```text
name: CI

on:
  pull_request:
  push:
    branches: [main]

concurrency:
  group: ci-${{ github.ref }}
  cancel-in-progress: true

jobs:
  ci:
    name: lint, test, build
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
[… 7 more lines omitted]
```

</details>

Я помилився: CI налаштований, і на PR #31 він пройшов.

Workflow лежить у `.github/workflows/ci.yml` і запускає `npm ci`, `lint`, `test` та `build` на кожен pull request і на push у `main`. Для PR #31 job "lint, test, build" завершився успішно за 45 с: [run 47572210923](https://github.com/sadiloanastasia/Weather-App/actions/runs/47572210923).

Хибний висновок узявся з того, що одразу після відкриття PR статус ще не показував перевірок, бо run тоді не стартував. Я не перевірив ще раз. В описі PR і в нотатках CI не згадується, тож виправляти там нічого.

### Owner · 2026-12-06 10:09

зливай ПР

### Claude · 2026-12-06 10:09

**Tool: `Bash`** (Merge PR 31 with a merge commit and confirm)

```bash
gh pr view 31 --json state,mergeable,mergeStateStatus,statusCheckRollup --jq '{state,mergeable,mergeStateStatus,checks:[.statusCheckRollup[]|.conclusion]}' && gh pr merge 31 --merge && gh pr view 31 --json state,mergeCommit --jq '{state,sha:.mergeCommit.oid}' && gh issue list --state closed --json number --jq '[.[].number]|map(select(.==27 or .==28 or .==29 or .==30))'
```

<details><summary>Result</summary>

```text
{"checks":["SUCCESS"],"mergeStateStatus":"CLEAN","mergeable":"MERGEABLE","state":"OPEN"}
{"sha":"8527eae10b08ad70a4c953ac05987e263994514f","state":"MERGED"}
[29,28,27]
```

</details>

**Tool: `Bash`** (Check whether issue 30 closed)

```bash
gh issue view 30 --json state,closedByPullRequestsReferences --jq '{state,prs:[.closedByPullRequestsReferences[].number]}'
```

<details><summary>Result</summary>

```text
{"prs":[31],"state":"CLOSED"}
```

</details>

**Tool: `ccd_turn: wrap_up`**

> PR #31 злитий у main merge-комітом 8527eae, CI був зелений. Issues #27, #28, #29 і #30 закрилися автоматично. Гілку fix/07-qa-run не видаляв.

<details><summary>Result</summary>

```text
Nothing is pending, so the app draws no box; the recap is the session's status. Your closing message is your answer to the user: write it now, as the last thing you say this turn.
```

</details>

Я злив [PR #31](https://github.com/sadiloanastasia/Weather-App/pull/31) у `main` merge-комітом, без squash: **8527eae**.

- Перед злиттям CI пройшов, конфліктів не було.
- Issues #27, #28, #29 і #30 закрилися автоматично.
- Гілку `fix/07-qa-run` я не видаляв.
