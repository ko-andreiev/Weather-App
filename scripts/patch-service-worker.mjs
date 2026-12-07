// Runs after `ng build` (see the `build` script in package.json).
//
// Angular's service worker (ngsw-worker.js) caches the app shell only when it is idle: 5 s after
// the last request it handles, at most 30 s after it starts. A real first visit keeps making
// requests (lazy chunks, weather, search), so a user who left within about 10 s had nothing
// cached and the app did not open offline (issue #43).
//
// This makes the built worker start caching the app shell as soon as it starts. Requests do not
// wait for it: they are served the same way as while the idle caching runs. (On localhost
// Angular caches at once too, but makes every request wait until the cache is full.)
// The build fails if the worker code no longer matches.
import { readFileSync, writeFileSync } from 'node:fs';

const WORKER = 'dist/weather-app/browser/ngsw-worker.js';
const ORIGINAL = [
  '      if (isLocalhost(this.scope.registration.scope)) {',
  '        return initialize();',
  '      }',
  '      this.idle.schedule(`initialization(${appVersion.manifestHash})`, initialize);',
].join('\n');
const PATCHED = [
  '      // weather-app: cache the app shell at once, in the background (scripts/patch-service-worker.mjs).',
  '      initialize();',
].join('\n');

const source = readFileSync(WORKER, 'utf8');
const found = source.split(ORIGINAL).length - 1;
if (found === 0 && source.includes(PATCHED)) {
  console.log(`${WORKER}: already patched`);
} else if (found !== 1) {
  throw new Error(
    `${WORKER}: expected the app shell caching code once, found it ${found} times. ` +
      'The Angular service worker changed: check whether this patch is still needed.',
  );
} else {
  writeFileSync(WORKER, source.replace(ORIGINAL, PATCHED));
  console.log(`${WORKER}: caches the app shell at once`);
}
