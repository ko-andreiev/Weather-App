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
- All work goes to `ko-andreiev/Weather-App` only. Never push, open PRs or issues against `sadiloanastasia/Weather-App`, and never add it as a remote.

## New features: one session each, blind smoke test after every 3 changes

The **main session** is the one where the owner asks for a feature. It plans, merges and runs the smoke tests; it does not write the feature's code.

1. **One session per feature.** The main session creates the stage issue and starts a new session for the feature (`start_session`, own worktree, branch `feat/NN-name`). The brief gives the owner's requirement, the issue number and points to this file. The feature session implements, writes unit tests, runs lint, tests and build, checks the feature in a browser itself, opens the PR and reports back. A fix is a change too: it gets its own session and a `fix/NN-name` branch.
2. **Merge.** There are no separate acceptance checks per feature. The main session merges a PR (merge commit) when CI is green, there are no conflicts, the feature session's report shows its checks done, and the owner has approved the merge.
3. **Smoke test after every 3 changes.** A change is a merged `feat` or `fix` PR; `docs`, `chore` and `test` PRs do not count. When 3 changes have been merged since the last smoke test, the main session runs a blind smoke test of the whole app on `main`:
   - **Expected results** are written by the main session: numbered smoke checks covering the main paths of the whole app (search, city page, favorites, offline, the features added since the last run), each with steps and the expected result. They exist only in the main session until the run is done: never in a brief, an issue, a PR, a commit, a file (in the repo, including `qa/`, or outside it) or a message to another session.
   - **A separate testing session** (`start_session`, fresh context, own worktree with the tested `main` commit checked out detached) gets the steps alone: what to run or open, what to click or type, which values to read and how to report them. It does not write code or touch GitHub. It writes what it observed per check (exact values, text, command output, screenshot paths) to `~/projects/weather-app-qa/smoke-<N>.md`, outside the repo, with the tested commit at the top, and its final report gives that path. No expected values, no pass/fail; a verdict in the report is ignored.
   - **Comparison in the main session.** The main session compares each actual result with its expected result and reports a verdict per check to the owner: pass, or fail with expected vs actual. Each failure becomes an issue (observed facts and the requirement) and a fix session; the failed checks run again in a testing session after the fixes.
   - The next count of 3 starts after the tested commit.

Keep at most 2 sessions or subagents working at the same time (the owner's machine has 8 GB of RAM); a feature session and a testing session take turns, they do not both work at once.

## Never

- NgModules; `standalone: true`; explicit `ChangeDetectionStrategy.OnPush`; `CommonModule` imports
- `*ngIf` / `*ngFor` (use `@if` / `@for`); `@for` without `track`
- `@Input` / `@Output` decorators (use `input()` / `output()`); constructor injection (use `inject()`)
- `effect()` that writes to a signal (use `computed` / `linkedSignal`)
- `any`
