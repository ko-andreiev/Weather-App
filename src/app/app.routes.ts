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
