import { Routes } from '@angular/router';
import { PAGE_SHOWS_OFFLINE } from './features/offline/offline-banner';
import { PAGE_HAS_SKY } from './shared/sky';

export const routes: Routes = [
  {
    path: '',
    title: 'Погода',
    data: { [PAGE_HAS_SKY]: true },
    loadComponent: () => import('./features/home/home-page').then((m) => m.HomePage),
  },
  {
    // City route: `/city/:id`, where `:id` is the Open-Meteo geocoding id (e.g. `/city/698740`
    // is Odesa, Ukraine). The id alone restores the whole city (name, region, country,
    // coordinates, time zone) via `GeocodingClient.getById`, so a page refresh or a shared link
    // works and the URL stays short. Build links with `cityLink()` from `features/city/city-link`.
    path: 'city/:id',
    title: 'Погода',
    // The page shows its own "no internet" notice with the saved forecast.
    data: { [PAGE_SHOWS_OFFLINE]: true, [PAGE_HAS_SKY]: true },
    loadComponent: () => import('./features/city/city-page').then((m) => m.CityPage),
  },
  {
    // Day route: `/city/:id/day/:date`, where `:date` is the city-local ISO date of one of the
    // 7 forecast days (e.g. `/city/703448/day/2026-12-09`). Build links with `dayLink()`.
    path: 'city/:id/day/:date',
    title: 'Погода',
    data: { [PAGE_SHOWS_OFFLINE]: true, [PAGE_HAS_SKY]: true },
    loadComponent: () => import('./features/city/day-page').then((m) => m.DayPage),
  },
  { path: '**', redirectTo: '' },
];
