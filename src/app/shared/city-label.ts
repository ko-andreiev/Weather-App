import { City } from '../core/city.model';

/** How one city is shown in a list of cities. */
export interface CityLabel {
  readonly name: string;
  /**
   * District, e.g. "Баштанський район". Only set when another city in the same list has the
   * same name, region and country.
   */
  readonly district?: string;
  /** "Кіровоградська область, Україна"; empty when Open-Meteo has neither. */
  readonly place: string;
}

/** Region and country, e.g. "Одеська Область, Україна": tells same-named cities apart. */
export function cityPlace(city: Pick<City, 'admin1' | 'country'>): string {
  return [city.admin1, city.country].filter(Boolean).join(', ');
}

/** Labels for a list of cities, in the same order. */
export function labelCities(cities: readonly City[]): CityLabel[] {
  const key = (city: City) => `${city.name}|${cityPlace(city)}`;
  const counts = new Map<string, number>();
  for (const city of cities) {
    counts.set(key(city), (counts.get(key(city)) ?? 0) + 1);
  }
  return cities.map((city) => ({
    name: city.name,
    district: (counts.get(key(city)) ?? 0) > 1 ? city.admin2 : undefined,
    place: cityPlace(city),
  }));
}
