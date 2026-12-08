# Погода (weather app)

A mobile-friendly weather web app in Ukrainian. Search a city in Ukrainian or English, pick the right one when several share a name, and see the current weather and a 7-day forecast in the city's local time, with any day of it hour by hour. Favorite cities are kept between visits. When the network or the weather service fails, the app shows the last saved forecast for the city with the time of the data («дані на HH:MM»), and it opens offline after the first visit.

**Production:** https://weather-app-nine-mu-58.vercel.app

The task is in [`docs/TASK.md`](docs/TASK.md) (Ukrainian). Test cases and QA run reports are in [`qa/`](qa/), the AI session exports in [`ai-sessions/`](ai-sessions/).

## Run locally

Requirements: Node.js 22, version 22.22 or newer ([`.nvmrc`](.nvmrc) selects 22, `package.json` `engines` sets the minimum), and npm. No API keys are needed.

```bash
git clone https://github.com/ko-andreiev/Weather-App.git
cd Weather-App
nvm use        # or install Node 22.22+ another way
npm ci
npm start      # dev server on http://localhost:4200
```

| Command          | What it does                                                    |
| ---------------- | --------------------------------------------------------------- |
| `npm start`      | Dev server with live reload on http://localhost:4200            |
| `npm test`       | Unit tests (Vitest), single run                                 |
| `npm run lint`   | ESLint (angular-eslint) and the Prettier check                  |
| `npm run build`  | Production build with the service worker in `dist/weather-app/` |
| `npm run format` | Format all files with Prettier                                  |

The dev server does not register the service worker. To try the offline behaviour locally, serve the production build with a single-page-app fallback, open a city once, then go offline in the browser:

```bash
npm run build
npx serve@14 -s dist/weather-app/browser -l 8080   # http://localhost:8080
```

## How it is built

The app is Angular 22 with standalone components, signals and zoneless change detection, Angular Material for forms, lists and messages, and SCSS. There is no backend: the browser calls free public APIs that need no key. `src/app/core` holds the API clients, models and storage adapters, `src/app/shared` the pure helpers (time, units, weather codes, labels, icons), and `src/app/features` the pages: home (search, favorites with their current weather, geolocation suggestion, a note for new users), the city page `/city/:id` and its day page `/city/:id/day/:date`, the help dialog and the offline banner. Both pages are drawn on a sky gradient for the time of day: the device's clock on the home page, the city's local time on a city page; the sky colors keep white text at a contrast of at least 4.5:1. City search debounces typing by 300 ms and asks Open-Meteo geocoding (`language=uk`) and Photon (OpenStreetMap) in parallel. Photon adds alternative names such as Kiev, Tokio or Lemberg; its hits are resolved to Open-Meteo cities, and one ranking policy keeps only settlements and puts exact names, capitals and larger places first. The city page loads the current weather, 7 days and their hours from the Open-Meteo forecast API with `httpResource` and `timezone=auto`, refreshes every 15 minutes while visible, and retries on demand. All dates and times go through `src/app/shared/time.ts`, which works in the city's time zone and never parses dates with `new Date(string)` (an ESLint rule enforces this), so times are the city's, not the device's. Favorites, saved forecasts, closed hints and the temperature unit live in `localStorage` through one adapter that stores `{ version, items }` and treats broken or other-version data as empty instead of crashing. The service worker from `@angular/pwa` caches the app shell, fonts and icons (icons are inline SVG, no icon font), but never weather data. Angular's worker caches the app shell only after 5 s without requests (at most 30 s), which a short first visit does not reach, so `scripts/patch-service-worker.mjs` runs after `ng build` and makes it start caching in the background as soon as it starts; the build fails if Angular's worker code changes. On the home page the app can suggest the user's city: it asks for the location, rounds the coordinates to 2 decimals (about 1 km), gets place names from BigDataCloud's free client-side reverse geocoding and resolves them to an Open-Meteo city.

### Why these choices

- **Angular**: everything the app needs comes with Angular itself, with no third-party UI, state or HTTP libraries: routing, HTTP, forms, testing, a service worker and Material components (the only extra package is the Roboto font). Its learning curve is longer than that of lighter frameworks, but working with AI tools makes up for it. Large enterprises use it, and that weighed in the choice too.
- **Open-Meteo**: free, no API key, CORS-enabled, so the app needs no backend and no secrets. Geocoding returns Ukrainian names (`language=uk`), and the forecast API returns the city's time zone with the data (`timezone=auto`), which the local-time requirement needs.
- **Vercel**: free hosting for a static single-page app, builds from GitHub on every push to `main`, and lets the repo set rewrites and cache headers in `vercel.json`.

## Own features

The home page also explains the app to new users: a «Вперше тут?» note says what the app does and closes for good with «Зрозуміло», and «?» in the header opens «Як користуватися» with the six steps (search, choosing among same-named cities, favorites, the hourly forecast, offline data, the city suggestion). Favorites show as tiles with the temperature now in each city, loaded with one Open-Meteo request for all of them.

### °C / °F switch

A «°C | °F» switch in the header shows every temperature in the app (now, «відчувається як», the 7 days, favorite tiles, the city suggestion) in degrees Celsius or Fahrenheit. The weather data stays in °C and is converted only for display, so switching sends no request and works offline, saved forecasts included. The choice is kept in `localStorage` (`weather.temperatureUnit`, through the same versioned adapter) and follows a change made in another tab; anything unreadable counts as °C, the default.

### Hour by hour for each day

Every day in «Прогноз на 7 днів» opens its own page, `/city/:id/day/:date` with the city's local date (`/city/703448/day/2026-12-09`), so reload, back and shared links work. It shows the day («Сьогодні», «Завтра» or the weekday) with its date, the weather, the highest and lowest temperature, precipitation and its chance, the strongest wind, sunrise and sunset (or «Полярна ніч» / «Полярний день»), and then every hour of that day in the city's time: weather, temperature, chance of precipitation and wind. For today the hours start at the city's current hour. The data comes with the same forecast request, so the °C / °F switch and the offline copy apply here too. A date outside the forecast says «Цього дня немає в прогнозі» and links back to the city. Why: the 7-day list answers "what kind of day", but plans need "when": when the rain starts, whether it is dry by the evening.

### Offline saved forecast

Every forecast the app loads is saved per city (up to 20 cities). When the network or the weather API fails, or the browser reports it is offline, the city page and its day pages show the saved forecast with a notice such as «Не вдалося оновити: немає з'єднання з інтернетом. Показано дані на 14:30.» and «Спробувати ще». A city opened before shows its saved copy at once while fresh data loads («Оновлюємо прогноз…»). The service worker caches the app shell, so the app, favorites and deep links such as `/city/703448` open without a network after the first visit. The app shell is cached about 1 s after the first page opens on a fast connection and about 6 s on a slow one (1.6 Mbit/s); a visit closed before that leaves nothing to open offline. An app-wide banner says when the device is offline.

Why this one: weather is most needed on the go, where the connection is weak or missing (metro, road, mountains). The task already asks for a clear message when there is no internet; this goes further and still shows something useful, labeled with its age so it is never mistaken for live data.

### City suggestion by geolocation

This one was not planned at the start; it was added later on the owner's request. When the home page opens, the app asks for the device location and, if it finds the city, shows a card «Схоже, ви тут:» with the city, its region and country, and the buttons «Показати погоду» and «Ні». The app never opens a city by itself, and if anything fails (permission denied, no position, a service unavailable) it simply shows no card. Coordinates are rounded to about 1 km before they leave the device. The point is to show the weather where the user is in one tap, without typing a city name.

## Deploy

Vercel builds the `main` branch of this repository on every push (`npm run build`, output `dist/weather-app/browser`, both set in `vercel.json`). Preview deployments for other branches are turned off in [`vercel.json`](vercel.json), so only reviewed and merged code is published. The same file rewrites every path to `index.html` for client-side routes and sets cache headers: `no-cache` for the service worker files (`ngsw-worker.js`, `ngsw.json`), the manifest and `/index.html`, so a new version is picked up on the next visit (page routes such as `/` and `/city/703448` get Vercel's default `max-age=0, must-revalidate`, with the same effect), and one year `immutable` for hashed bundles. GitHub Actions runs `npm ci`, lint, tests and build on every pull request and on `main`; `main` is protected and needs that check to pass.

## Testing

- **Unit and component tests** (Vitest, `npm test`): time zone handling, API clients and parsing, search ranking with recorded real API answers, storage adapters with broken data, offline and timeout behaviour with fake time, and component tests for every page.
- **Black-box QA** in [`qa/`](qa/): a separate Claude Code session wrote the test cases from `docs/TASK.md` only, in a folder outside this repository, with no access to the source code (its instructions and permissions are in `qa/qa-session.CLAUDE.md` and `qa/qa-session.settings.json`). The owner approved the test case template (`qa/template.md`) and then the pool of 43 cases (`qa/cases/`), mapped to the requirements in `qa/matrix.md`. For each run, an executor subagent received only the ID, preconditions and steps of each case, never the expected result, and ran them with Playwright against a local production build, saving what it saw with screenshots. The QA session compared that with the expected results. Run reports are in [`qa/runs/`](qa/runs/): run 1 found 4 bugs (#27–#30), each filed as a GitHub issue and fixed in its own `fix:` commit (PR #31); run 2 re-tested them and the 3 cases blocked in run 1, with no new defects.
- **Manual checks**: each stage's PR lists what was checked in the browser at 375 px and desktop widths; the owner tested the app on an iPhone, and those findings became bugs #21 and #22 and test cases TC-038–043.

## Not done and limitations

- City search uses the public Photon server (`photon.komoot.io`) to find alternative names (Kiev, Tokio, Lemberg). It states no numeric rate limit, only that "extensive usage will be throttled", with no availability guarantee ([photon.komoot.io](https://photon.komoot.io/), [komoot/photon](https://github.com/komoot/photon)). The app sends one Photon request per search, after a 300 ms pause in typing. When Photon is throttled, down or slower than 3 s, the search shows Open-Meteo results only, without an error: alternative names are then not found (for «Kiev» the capital Київ is missing). Heavy traffic would need a self-hosted Photon instance.
- «Lemberg» finds Львів only after the places whose own name is Lemberg or sounds like it (Львів is 8th on 2026-12-06): exact names come first by design.
- Districts of places outside Ukraine come from Open-Meteo as they are, often not in Ukrainian («Politischer Bezirk Amstetten», «Municipality of Vojnik»). Only Ukrainian raions are translated.
- Places with the same name in the same raion look the same in the list: «Олександрівка» shows two rows «Одеський район, Одеська область, Україна».
- Search shows at most 10 results, with no way to narrow them down further.
- Short names can still sound alike: Photon's first city for «Tokio» brings Toki (Japan) into the list, and Open-Meteo's near spelling Kharko stays below Харків for «Kharkov».
- Some Open-Meteo entries have no Ukrainian name and stay in Latin script, for example «Hrushiv» next to «Грушів».
- The city suggestion needs BigDataCloud to name the settlement. In the countryside it often returns only the raion and the hromada, and then no suggestion appears. Any failure (permission denied, BigDataCloud or Open-Meteo unavailable, ad blocker) also shows no suggestion and no message, since search works without it.
- In Firefox, closing the location permission prompt without answering never calls back, so no suggestion appears in that visit.
- The city suggestion looks up GeoNames ids from BigDataCloud in Open-Meteo. Ids that Open-Meteo does not know answer 400; they are skipped, but the browser console logs the failed request.
- «Показано дані на HH:MM» is the time of the weather data, which Open-Meteo publishes in 15-minute steps, not the time the app fetched it. It can be up to 15 minutes earlier than the current time.
- The temperatures on the favorite tiles and in the city suggestion load once when the home page opens and are not refreshed while it stays open. When the request fails or the device is offline, a tile shows the current weather of the city's saved forecast with «дані на HH:MM», or only the name if the city was never opened.
- Each page loads the city and its forecast on its own: moving from the city page to a day page and back sends the two requests again, and for a moment the saved copy shows with «Оновлюємо прогноз…».
- A saved forecast with its 168 hours takes about 20 KB in `localStorage`, about 400 KB for the 20 cities kept. Forecasts saved before the day page (storage version 1) have no hours; they are dropped once, and the city needs one online visit to work offline again.
- City search needs the network: offline it shows «Немає з'єднання з інтернетом» with a retry, and only cities opened before have a saved forecast.
- Not run yet: the black-box QA smoke run against production (TC-001, the public link) and the re-test of the geolocation cases (R10) after the fixes for #34 and #25. The developer smoke check on production passed (desktop and 375 px, deep link refresh, offline start).

## How the work was organised with AI

All code, tests and docs were written by Claude Code sessions directed and reviewed by the owner. One orchestrator session split the task into stages, created a GitHub issue per stage, wrote a brief for each stage and started a separate session for it. It wrote no app code itself; it only committed the process setup and the approved QA files. Each stage session worked in its own git worktree and branch (`<type>/NN-name`), opened a PR that closes its issue, and the owner approved every PR before it was merged with a merge commit. Bugs found in testing went into separate issues and `fix:` commits. Sessions left hand-over notes for each other in a shared notes folder outside the repo. Exceptions to one PR per stage: the test cases of stage 6 came in three PRs (#15, #16, #26), stage 7 in two (#31 with the fixes, #32 with the run reports), and the deploy PR #33 only referenced issue #9, which was closed by hand after the production check.

The repository was created anew on 2026-12-05. The machine's default git identity belonged to another account, and the owner did not notice it in the early commits. To keep only her own account in the history, the history was rewritten with `git filter-repo` and a mailmap: only the commit authors changed, while code, messages and dates stayed the same. The issues were recreated and PRs #1 and #11–#16 replayed in the new repository, which is why they show as merged within two minutes of each other and some merge dates are earlier than the repository itself.

Agent instruction files:

- [`CLAUDE.md`](CLAUDE.md): project rules for every session: stack, product decisions, structure, language, process (branches, PRs, Conventional Commits) and the patterns that are not allowed.
- [`.claude/skills/`](.claude/skills/): the Angular developer and new-app skills (installed from the Angular team, pinned in `skills-lock.json`).
- [`.mcp.json`](.mcp.json): MCP servers for the Angular CLI and Playwright.
- [`qa/qa-session.CLAUDE.md`](qa/qa-session.CLAUDE.md) and [`qa/qa-session.settings.json`](qa/qa-session.settings.json): instructions and permission rules of the isolated QA session.

Session exports, one Markdown file per session with an index: [`ai-sessions/`](ai-sessions/).
