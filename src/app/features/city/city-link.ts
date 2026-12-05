/** Router commands for the city page, e.g. `[routerLink]="cityLink(city.id)"`. */
export function cityLink(id: number): readonly ['/city', number] {
  return ['/city', id];
}
