import { City } from '../core/city.model';
import { ukrainianDistrict } from './ua-raions';

/** How one city is shown in a list of cities. */
export interface CityLabel {
  readonly name: string;
  /** District, e.g. "Дрогобицький район"; see `cityDistrict`. */
  readonly district?: string;
  /** "Кіровоградська область, Україна"; empty when Open-Meteo has neither. */
  readonly place: string;
}

/** A generic word after the region's own name, written with a capital letter by Open-Meteo. */
const GENERIC_REGION_WORD = /(\s)(Область|Район|Край|Округ|Повіт)(?=$|[\s,])/gu;

/**
 * A region name as Ukrainian spelling wants it: Open-Meteo's "Львівська Область" becomes
 * "Львівська область". A capital at the start stays ("Місто Київ"). Applied on display only,
 * so stored cities keep Open-Meteo's text.
 */
export function regionName(name: string): string {
  return name.replace(
    GENERIC_REGION_WORD,
    (_, space: string, word: string) => space + word.toLocaleLowerCase('uk'),
  );
}

/** Region and country, e.g. "Одеська область, Україна": tells same-named cities apart. */
export function cityPlace(city: Pick<City, 'admin1' | 'country'>): string {
  return [city.admin1 && regionName(city.admin1), city.country].filter(Boolean).join(', ');
}

/**
 * The district (Open-Meteo `admin2`) when it helps to tell the place apart: two villages named
 * «Грушів» lie in Львівська область, one in Дрогобицький район, one in Яворівський район
 * (issue #25). Shown for every ordinary settlement, whether or not a namesake is in sight, so it
 * is the same in search, favorites, the city page and the geolocation card. Not shown for a
 * capital or an administrative centre (`PPLC`, `PPLA*`): Львів is known without its raion.
 *
 * Without a feature code the kind of place is unknown, so no district is shown: a city stored
 * before the code was saved could be Львів. `FavoriteFeatureCodes` and the city page fill the
 * code in. Ukrainian raions written in Latin come out in Ukrainian (`ukrainianDistrict`).
 */
export function cityDistrict(
  city: Pick<City, 'name' | 'admin2' | 'countryCode' | 'featureCode'>,
): string | undefined {
  const code = city.featureCode;
  if (!city.admin2 || !code || code === 'PPLC' || code.startsWith('PPLA')) {
    return undefined;
  }
  const district = regionName(ukrainianDistrict(city.admin2, city.countryCode));
  return district === city.name ? undefined : district;
}

/**
 * District, region and country in one line, e.g. "Дрогобицький район, Львівська область,
 * Україна", for places that show the city on its own (city page, geolocation card).
 */
export function cityPlaceWithDistrict(city: City): string {
  return [cityDistrict(city), cityPlace(city)].filter(Boolean).join(', ');
}

/** How `city` is shown in a list of cities. */
export function cityLabel(city: City): CityLabel {
  return { name: city.name, district: cityDistrict(city), place: cityPlace(city) };
}
