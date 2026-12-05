import { City } from '../city.model';
import { PhotonApiFeature, PhotonApiResponse } from './photon-client';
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

/** A feature of a raw Photon answer, with the fields the app reads. */
function photonFeature(
  name: string,
  osmValue: string,
  latitude: number,
  longitude: number,
): PhotonApiFeature {
  return {
    geometry: { coordinates: [longitude, latitude] },
    properties: { name, osm_value: osmValue },
  };
}

/** A Photon hit (`lang=en`). */
export function photonHit(
  name: string,
  latitude: number,
  longitude: number,
  osmPlace = 'city',
): PlaceHit {
  return { name, latitude, longitude, osmPlace };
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

/**
 * Open-Meteo's whole answer to «Kyiv» (issue #30): districts and a quarter (`PPLX`) and airports
 * among the settlements.
 */
export const KYIV_ALL_RESULTS: City[] = [
  KYIV_CAPITAL,
  place(13680589, 'Київський район', 'PPLX', 182900, 50.045, 36.289, 'Харківська Область'),
  KYIV_VILLAGE,
  place(13561145, 'Київський район', 'PPLX', 139177, 48.046, 37.776, 'Донецька Область'),
  place(11566495, 'Kyyivka', 'PPL', 325, 46.217, 32.53, 'Херсонська область'),
  place(13561778, 'Київський район', 'PPLX', 110600, 49.609, 34.529, 'Полтавська область'),
  place(700711, 'Київське', 'PPL', 76, 51.697, 33.345, 'Сумська Область'),
  place(8630638, 'Kyyivs’ke', 'PPL', 34, 50.329, 33.909, 'Полтавська область'),
  place(705710, 'Kiyivs’ke', 'PPL', undefined, 48.134, 35.593, 'Дніпропетровська область'),
  place(705718, 'Kyyivets’', 'PPL', undefined, 49.432, 24.037, 'Львівська Область'),
  place(9187126, 'Kyivs’ke', 'PPL', undefined, 47.959, 35.995, 'Запорізька область'),
  place(13645652, 'Київський квартал', 'PPLX', 1800, 51.52, 30.75, 'Київська область'),
  place(6300952, 'Міжнародний аеропорт Бориспіль', 'AIRP', undefined, 50.345, 30.895),
  place(6300960, 'Міжнародний аеропорт «Київ» (Жуляни)', 'AIRP', undefined, 50.402, 30.45),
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
  photonHit('Kieve', 53.2747285, 12.5951417, 'village'),
  photonHit('Kievskoye', 43.705, 44.645, 'village'),
  photonHit('Kiel', 54.3227085, 10.135555),
];

export const PHOTON_TOKIO: PlaceHit[] = [
  photonHit('Tokyo', 35.6768601, 139.7638947, 'province'),
  photonHit('Tokio', -8.4056507, 147.1551164, 'village'),
  photonHit('Toki', 35.352, 137.183),
];

export const PHOTON_LEMBERG: PlaceHit[] = [
  photonHit('Lemberg', 49.0006115, 7.3788996, 'village'),
  photonHit('Lemberg', 49.1711784, 7.6545316, 'village'),
  photonHit('Lemberg', 50.7256889, -103.2045147, 'town'),
  photonHit('Lemberge', 50.978, 3.771, 'village'),
  photonHit('Lviv', 49.842, 24.032),
];

export const PHOTON_KYIV: PlaceHit[] = [
  photonHit('Kyiv', 50.4500336, 30.5241361),
  photonHit('Kyivets', 49.432419, 24.037952, 'village'),
  photonHit('Kyivske', 47.3337322, 32.6252742, 'village'),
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

// «Kharkov» (issue #29), recorded on 2026-12-05.

/**
 * Photon's answer to «Kharkov» (`limit=10`): seven villages, then Kharkiv, which has
 * «Kharkov» only as another name, then Haskovo and Harsovo, fuzzy spellings.
 */
export const PHOTON_KHARKOV_RESPONSE: PhotonApiResponse = {
  features: [
    photonFeature('Kharkov', 'village', 40.5065742, 43.5937557),
    photonFeature('Kharkove', 'village', 47.338032, 35.816265),
    photonFeature('Kharkove', 'village', 50.717113, 33.112885),
    photonFeature('Kharkovskoye', 'village', 43.475769, 46.334373),
    photonFeature('Kharkovskoye', 'village', 50.2041, 39.0407),
    photonFeature('Kharkovskiy', 'village', 44.4782571, 41.1462308),
    photonFeature("Khar'kovka", 'village', 50.422485, 46.815887),
    photonFeature('Kharkiv', 'city', 49.9923181, 36.2310146),
    photonFeature('Haskovo', 'city', 41.9345727, 25.5556639),
    photonFeature('Harsovo', 'village', 41.4621586, 23.3843858),
  ],
};

/** Open-Meteo's answer to «Kharkov»: villages and an airfield, no Харків. */
export const KHARKOV_RESULTS: City[] = [
  place(585961, 'Kharko', 'PPL', undefined, 40.95, 48.76667, 'Шабранський район'),
  place(706478, 'Kharkove', 'PPL', undefined, 50.71667, 33.11667, 'Чернігівська'),
  place(9185236, 'Kharkove', 'PPL', undefined, 47.33801, 35.81889, 'Запорізька область'),
  place(2022620, 'Khar’kovka', 'PPL', undefined, 50.13505, 129.07768, 'Амурська область'),
  place(11459462, 'Kharkovskiy', 'AIRF', undefined, 46.99561, 41.49263, 'Ростовська область'),
];

export const KHARKIV = place(
  706483,
  'Харків',
  'PPLA',
  1421125,
  49.98177,
  36.25475,
  'Харківська Область',
);

/** Open-Meteo's answer to «Kharkiv», first hits. */
export const KHARKIV_RESULTS: City[] = [
  KHARKIV,
  place(11524221, 'Харківка', 'PPL', 513, 49.01683, 30.30881, 'Черкаська область'),
  place(706480, 'Kharkivka', 'PPL', 56, 51.70236, 34.24419, 'Сумська Область'),
];

export const HASKOVO = place(730435, 'Хасково', 'PPLA', 64564, 41.93415, 25.55557, 'Haskovo');

/** Open-Meteo's answer to «Haskovo». */
export const HASKOVO_RESULTS: City[] = [
  HASKOVO,
  place(7731088, 'Haskovo Malevo Airport', 'AIRP', undefined, 41.8718, 25.6048, 'Haskovo'),
];
