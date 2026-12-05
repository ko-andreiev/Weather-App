import { City } from '../city.model';
import { PlaceHit } from './place-search-provider';

/** A city as Open-Meteo returns it (`language=uk`), with the fields the ranking uses. */
export function place(
  id: number,
  name: string,
  featureCode: string,
  population: number | undefined,
  latitude: number,
  longitude: number,
  admin1?: string,
): City {
  return {
    id,
    name,
    admin1,
    latitude,
    longitude,
    timezone: 'UTC',
    featureCode,
    population,
  };
}

/** A Photon hit (`lang=en`). */
export function photonHit(
  name: string,
  latitude: number,
  longitude: number,
  major = true,
): PlaceHit {
  return { name, latitude, longitude, major };
}

// Real Open-Meteo answers, first hits, checked on 2026-12-05.

export const TOKYO_CAPITAL = place(1850147, 'Токіо', 'PPLC', 9733276, 35.6895, 139.69171, 'Токіо');

/** «Tokyo»: the capital, then a village, a mountain, a heliport and parks (issue #22). */
export const TOKYO_RESULTS: City[] = [
  TOKYO_CAPITAL,
  place(2085290, 'Tokyo', 'PPL', undefined, -8.4, 147.15, 'Центральна провінція'),
  place(7945384, 'Tokyo', 'PPLL', undefined, 29.17, 83.163, 'Karnali Province'),
  place(1850142, 'Tōkyō Zan', 'MT', undefined, 37.944, 138.475, 'Префектура Ніїґата'),
  place(4737031, 'Tokyo Hill', 'MT', undefined, 26.921, -97.864, 'Техас'),
  place(1834300, 'Tonggŏch’ado-ri', 'PPL', undefined, 34.238, 125.939, 'Jeollanam-do'),
  place(6301828, 'Tokyo Heliport', 'AIRH', undefined, 35.633, 139.85, 'Префектура Чіба'),
  place(10904583, 'Tokyo Disney Land', 'PRK', undefined, 35.633, 139.881, 'Префектура Чіба'),
  place(10958042, 'Tōkyōkō Yachō Kōen', 'PRK', undefined, 35.584, 139.763, 'Токіо'),
];

/** «Tokio»: villages in the Americas and Africa, no capital. */
export const TOKIO_RESULTS: City[] = [
  place(5062191, 'Tokio', 'PPL', undefined, 47.925, -98.816, 'Північна Дакота'),
  place(948545, 'Tokio', 'PPL', undefined, -22.483, 28.917, 'Лімпопо'),
  place(4022606, 'Tokio', 'PPL', undefined, 24.688, -100.234, 'Estado de Nuevo León'),
];

export const KYIV_CAPITAL = place(703448, 'Київ', 'PPLC', 2952301, 50.45466, 30.5238, 'Місто Київ');
export const KYIV_VILLAGE = place(
  704213,
  'Київ',
  'PPL',
  108,
  47.86401,
  31.02245,
  'Миколаївська область',
);

/** «Kyiv» and «Київ». */
export const KYIV_RESULTS: City[] = [
  KYIV_CAPITAL,
  place(13680589, 'Київський район', 'PPLX', 182900, 50.045, 36.289, 'Харківська Область'),
  KYIV_VILLAGE,
];

/** «Kiev»: small places, no capital. */
export const KIEV_RESULTS: City[] = [
  place(827619, 'Kiev', 'PPL', 1, 59.599, 55.208, 'Пермський край'),
  place(2890943, 'Kieve', 'PPL', 164, 53.275, 12.594, 'Мекленбург-Передня Померанія'),
  place(6697077, 'Kievskiy', 'PPL', 9700, 55.43, 36.867, 'Московська область'),
];

export const KIEL = place(2891122, 'Кіль', 'PPLA', 252668, 54.321, 10.135, 'Шлезвіг-Гольштейн');

export const LVIV = place(702550, 'Львів', 'PPLA', 717273, 49.83826, 24.02324, 'Львівська Область');

/** «Lviv». */
export const LVIV_RESULTS: City[] = [
  LVIV,
  place(11147751, 'L’viv', 'PPL', 113, 47.861, 33.551, 'Дніпропетровська область'),
  place(6300963, 'Міжнародний аеропорт «Львів»', 'AIRP', undefined, 49.812, 23.956),
];

/** «Lemberg»: a mountain first, then villages; no Lviv. */
export const LEMBERG_RESULTS: City[] = [
  place(2878950, 'Лемберг', 'MT', undefined, 48.151, 8.75, 'Баден-Вюртемберг'),
  place(3003495, 'Lemberg', 'PPL', 1511, 49.002, 7.379, 'Гранд-Ест'),
  place(2878948, 'Lemberg', 'PPLA4', 4317, 49.173, 7.651, 'Рейнланд-Пфальц'),
  place(6052153, 'Lemberg', 'PPL', undefined, 50.733, -103.201, 'Саскачеван'),
];

// Real Photon answers (`lang=en`, `layer=city`, `osm_tag=place`), checked on 2026-12-05.

export const PHOTON_KIEV: PlaceHit[] = [
  photonHit('Kyiv', 50.4500336, 30.5241361),
  photonHit('Kieve', 53.2747285, 12.5951417, false),
  photonHit('Kievskoye', 43.705, 44.645, false),
  photonHit('Kiel', 54.3227085, 10.135555),
];

export const PHOTON_TOKIO: PlaceHit[] = [
  photonHit('Tokyo', 35.6768601, 139.7638947, false), // place=province
  photonHit('Tokio', -8.4056507, 147.1551164, false),
  photonHit('Toki', 35.352, 137.183),
];

export const PHOTON_LEMBERG: PlaceHit[] = [
  photonHit('Lemberg', 49.0006115, 7.3788996, false),
  photonHit('Lemberg', 49.1711784, 7.6545316, false),
  photonHit('Lemberg', 50.7256889, -103.2045147),
  photonHit('Lemberge', 50.978, 3.771, false),
  photonHit('Lviv', 49.842, 24.032),
];

export const PHOTON_KYIV: PlaceHit[] = [
  photonHit('Kyiv', 50.4500336, 30.5241361),
  photonHit('Kyivets', 49.432419, 24.037952, false),
  photonHit('Kyivske', 47.3337322, 32.6252742, false),
];

export const KAMIANETS = place(
  699756,
  "Кам'янець",
  'PPLA2',
  5675,
  48.361,
  32.655,
  'Кіровоградська область',
);
export const KAMIANETS_PODILSKYI = place(
  706950,
  'Кам’янець-Подільський',
  'PPLA2',
  97908,
  48.679,
  26.585,
  'Хмельницька область',
);

/** «Кам'янець» from Open-Meteo: the exact name first. */
export const KAMIANETS_RESULTS: City[] = [KAMIANETS, KAMIANETS_PODILSKYI];

/** «Кам'янець» from Photon: the larger Кам'янець-Подільський first. */
export const PHOTON_KAMIANETS: PlaceHit[] = [
  photonHit('Kamianets-Podilskyi', 48.6781294, 26.5854027),
  photonHit('Kamianets', 48.3606235, 32.6573282),
];
