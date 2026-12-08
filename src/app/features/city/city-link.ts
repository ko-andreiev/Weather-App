/** Router commands for the city page, e.g. `[routerLink]="cityLink(city.id)"`. */
export function cityLink(id: number): readonly ['/city', number] {
  return ['/city', id];
}

/**
 * Router commands for one forecast day of a city, e.g. `dayLink(703448, '2026-12-09')`.
 * `date` is the city-local ISO date.
 */
export function dayLink(id: number, date: string): readonly ['/city', number, 'day', string] {
  return ['/city', id, 'day', date];
}
