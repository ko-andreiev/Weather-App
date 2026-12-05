import {
  ApplicationConfig,
  inject,
  isDevMode,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideHttpClient, withFetch } from '@angular/common/http';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { provideServiceWorker } from '@angular/service-worker';
import { routes } from './app.routes';
import { AppUpdates } from './core/app-updates';
import { provideIcons } from './shared/icons';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withFetch()),
    provideRouter(routes, withComponentInputBinding()),
    // Caches the app shell (ngsw-config.json) so the app opens offline after the first visit.
    // Weather data is not cached here: the city page keeps its own copy (SavedForecasts).
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000',
    }),
    // SVG icons for <mat-icon svgIcon="...">, bundled with the app (no icon font).
    provideIcons(),
    // Offers a reload when the service worker has a new version of the app.
    provideAppInitializer(() => inject(AppUpdates).start()),
  ],
};
