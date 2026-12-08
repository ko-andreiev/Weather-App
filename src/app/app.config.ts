import {
  ApplicationConfig,
  inject,
  isDevMode,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideHttpClient, withFetch } from '@angular/common/http';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';
import { provideServiceWorker } from '@angular/service-worker';
import { routes } from './app.routes';
import { AppUpdates } from './core/app-updates';
import { provideIcons } from './shared/icons';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withFetch()),
    // A new page opens at the top; browser back returns to where the previous page was scrolled
    // (e.g. from a day page back to the 7-day list).
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled' }),
    ),
    // Caches the app shell (ngsw-config.json) so the app opens offline after the first visit.
    // Weather data is not cached here: the city page keeps its own copy (SavedForecasts).
    // Registered at startup and patched to cache at once (scripts/patch-service-worker.mjs), so
    // a short first visit is enough. Waiting for a stable app could take up to 30 s.
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerImmediately',
    }),
    // SVG icons for <mat-icon svgIcon="...">, bundled with the app (no icon font).
    provideIcons(),
    // Offers a reload when the service worker has a new version of the app.
    provideAppInitializer(() => inject(AppUpdates).start()),
  ],
};
