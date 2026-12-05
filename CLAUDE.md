# Weather app

Requirements: `docs/TASK.md` (original task, Ukrainian) is the source of truth. Read it before each stage.
Product decisions: Open-Meteo (geocoding with `language=uk`, forecast with `timezone=auto`, no API key). Own feature: when network or API fails, show the last saved forecast labeled "дані на HH:MM". The app shell is cached by a service worker (`@angular/pwa`) so it opens offline too. Extra feature: the home page suggests the user's city by geolocation; place names come from BigDataCloud `reverse-geocode-client` (free, no key, client-side, `localityLanguage=uk`), coordinates are rounded to 2 decimals (~1 km) before sending. City search also asks Photon (`photon.komoot.io`, OpenStreetMap, free, no key) for alternative names (Kiev, Tokio, Lemberg) and resolves its hits to Open-Meteo cities; when Photon fails, the search shows Open-Meteo results only. Hosting: Vercel, public GitHub repo; deploy happens only in stage 8, until then everything is developed and tested locally. Neutral name and look, no bank branding.

## Stack

Angular 22 (standalone, signals, zoneless, OnPush are defaults, do not restate them), SCSS, no SSR. Angular Material for forms, lists and messages. Vitest, ESLint (angular-eslint) + Prettier. Node 22.22+ (`.nvmrc`).

- Forecast: `httpResource`. City search: RxJS with `debounceTime`.
- Favorites: `localStorage` via a separate adapter with a schema version.
- All dates and times go through `src/app/shared/time.ts`, never `new Date(string)`. Show times in the city's local time, not the device's.
- Tap targets are at least 48×48 px. Use Material buttons, icon buttons and list items at their default size (density 0): they look 40 px but have a 48 px touch area. Do not override their sizes; a custom clickable element gets at least 48×48 px.

## Language

- Talk to the user in Ukrainian.
- Everything in the repo is English: code, comments, commits, PRs, README, tests. UI text for users is Ukrainian. Exception: `docs/TASK.md` stays Ukrainian. Test cases in `qa/` are English; UI strings and place names inside them stay Ukrainian in «» quotes.

## Commands

`npm start` (dev server) · `npm test` (Vitest, single run) · `npm run lint` (ESLint + Prettier check) · `npm run build` · `npm run format`. Run `npm run lint`, `npm test` and `npm run build` before saying a task is done.

## Structure

- `src/app/core`: services, models (API clients, storage adapters)
- `src/app/shared`: pipes, utilities (`time.ts`)
- `src/app/features/{search,city,favorites}`: feature components and routes

## Process

- Never commit to main directly; work on a `<type>/NN-name` branch, push, open a PR with `gh pr create` using the template (`.github/pull_request_template.md`). `<type>` matches the stage's main commit type: `feat`, `test`, `fix`, `chore`, `docs`; `NN` is the stage number.
- Each stage has a GitHub issue; the PR body says `Closes #<issue>`.
- One PR per stage, merged with a merge commit (no squash). Conventional Commits, one commit per task, bugs in separate `fix:` commits.

## Never

- NgModules; `standalone: true`; explicit `ChangeDetectionStrategy.OnPush`; `CommonModule` imports
- `*ngIf` / `*ngFor` (use `@if` / `@for`); `@for` without `track`
- `@Input` / `@Output` decorators (use `input()` / `output()`); constructor injection (use `inject()`)
- `effect()` that writes to a signal (use `computed` / `linkedSignal`)
- `any`
