import { City } from './city.model';
import { Coordinates } from './forecast.model';
import { ReverseGeocodingApiResponse } from './reverse-geocoding-client';

// Real BigDataCloud answers (`localityLanguage=uk`, 2026-12-06), trimmed to the fields we use,
// and the Open-Meteo places behind their GeoNames ids (`/v1/get?language=uk`).

export const IN_LVIV: Coordinates = { latitude: 49.84, longitude: 24.03 };
export const IN_ODESA: Coordinates = { latitude: 46.48, longitude: 30.73 };
export const IN_KYIV: Coordinates = { latitude: 50.45, longitude: 30.52 };
export const NEAR_BILA_TSERKVA: Coordinates = { latitude: 49.75, longitude: 30.2 };

/** Central Lviv: neither `city` nor `locality` is the city (issue #34). */
export const LVIV_REPLY: ReverseGeocodingApiResponse = {
  city: 'Львівський район',
  locality: 'Галицький район (Львів)',
  localityInfo: {
    administrative: [
      { name: 'Україна', order: 5, adminLevel: 2, geonameId: 690791 },
      { name: 'Львівська область', order: 6, adminLevel: 4, geonameId: 702549 },
      { name: 'Львівський район', order: 7, adminLevel: 6, geonameId: 12189514 },
      { name: 'Львівська міська громада', order: 8, adminLevel: 7, geonameId: null },
      { name: 'Львів', order: 10, adminLevel: 9, geonameId: 702550 },
      { name: 'Галицький район (Львів)', order: 11, adminLevel: 10, geonameId: 703236 },
    ],
    informative: [
      { name: 'Європа', order: 1, geonameId: 6255148 },
      { name: 'Europe/Kyiv', order: 2, geonameId: null },
      { name: '79008', order: 3, geonameId: null },
      { name: 'Europe/Kiev', order: 4, geonameId: null },
      { name: 'Львівська міська рада', order: 9, geonameId: 9290819 },
    ],
  },
};

/** Central Odesa: the city is only in `informative`. */
export const ODESA_REPLY: ReverseGeocodingApiResponse = {
  city: 'Одеський район',
  locality: 'Приморський район',
  localityInfo: {
    administrative: [
      { name: 'Україна', order: 5, adminLevel: 2, geonameId: 690791 },
      { name: 'Одеська область', order: 6, adminLevel: 4, geonameId: 698738 },
      { name: 'Одеський район', order: 7, adminLevel: 6, geonameId: 12189513 },
      { name: 'Одеська міська громада', order: 9, adminLevel: 7, geonameId: null },
      { name: 'Приморський район', order: 10, adminLevel: 10, geonameId: 701965 },
    ],
    informative: [
      { name: 'Європа', order: 1, geonameId: 6255148 },
      { name: 'Europe/Kyiv', order: 2, geonameId: null },
      { name: 'Europe/Kiev', order: 3, geonameId: null },
      { name: '65023', order: 4, geonameId: null },
      { name: 'Одеса', order: 8, geonameId: 698740 },
    ],
  },
};

/** Central Kyiv: the capital is an administrative unit of its own, listed twice. */
export const KYIV_REPLY: ReverseGeocodingApiResponse = {
  city: 'Київ',
  locality: 'Шевченківський район',
  localityInfo: {
    administrative: [
      { name: 'Україна', order: 4, adminLevel: 2, geonameId: 690791 },
      { name: 'Київ', order: 6, adminLevel: 4, geonameId: 703448 },
      { name: 'Київ', order: 7, adminLevel: 4, geonameId: 703448 },
      { name: 'Шевченківський район', order: 8, adminLevel: 10, geonameId: 694120 },
    ],
    informative: [
      { name: 'Європа', order: 1, geonameId: 6255148 },
      { name: 'Europe/Kyiv', order: 2, geonameId: null },
    ],
  },
};

/** Tokyo: the prefecture (1850144) is listed below the city (1850147). */
export const TOKYO_REPLY: ReverseGeocodingApiResponse = {
  city: 'Токіо',
  locality: 'Район Шібуя',
  localityInfo: {
    administrative: [
      { name: 'Японія', order: 3, adminLevel: 2, geonameId: 1861060 },
      { name: 'Регіон Канто', order: 6, adminLevel: 3, geonameId: null },
      { name: 'Токіо', order: 8, adminLevel: 4, geonameId: 1850147 },
      { name: 'Токіо', order: 9, adminLevel: 4, geonameId: 1850144 },
      { name: 'Район Шібуя', order: 12, adminLevel: 7, geonameId: 11808021 },
    ],
    informative: [
      { name: 'Азія', order: 1, geonameId: 6255147 },
      { name: 'Asia/Tokyo', order: 2, geonameId: null },
      { name: 'Хонсю', order: 4, geonameId: 1862185 },
    ],
  },
};

/** Fields outside Bila Tserkva: only raion and hromada, no settlement. */
export const COUNTRYSIDE_REPLY: ReverseGeocodingApiResponse = {
  city: 'Білоцерківський район',
  locality: 'Білоцерківська міська громада',
  localityInfo: {
    administrative: [
      { name: 'Україна', order: 4, adminLevel: 2, geonameId: 690791 },
      { name: 'Київська область', order: 5, adminLevel: 4, geonameId: 703446 },
      { name: 'Білоцерківський район', order: 6, adminLevel: 6, geonameId: 712541 },
      { name: 'Білоцерківська міська громада', order: 8, adminLevel: 7, geonameId: 13543316 },
    ],
    informative: [
      { name: 'Європа', order: 1, geonameId: 6255148 },
      { name: 'Білоцерківський район', order: 7, geonameId: 712541 },
      { name: 'Томилівський ліс', order: 9, geonameId: null },
    ],
  },
};

function place(
  id: number,
  name: string,
  featureCode: string,
  latitude: number,
  longitude: number,
  admin1: string,
  admin2?: string,
): City {
  return {
    id,
    name,
    admin1,
    admin2,
    country: 'Україна',
    countryCode: 'UA',
    latitude,
    longitude,
    timezone: 'Europe/Kyiv',
    featureCode,
  };
}

/** Open-Meteo places by GeoNames id. Ids missing here are unknown to Open-Meteo. */
export const OPEN_METEO_BY_ID: Readonly<Record<number, City>> = {
  702550: place(702550, 'Львів', 'PPLA', 49.83826, 24.02324, 'Львівська Область', 'Lvivskyi Raion'),
  703236: place(703236, "Galyts'kyi rayon", 'ADM4', 49.83577, 24.02195, 'Львівська Область'),
  12189514: place(12189514, 'Lvivskyi Raion', 'ADM2', 49.87, 24.1, 'Львівська Область'),
  702549: place(702549, 'Львівська Область', 'ADM1', 49.71667, 23.91667, 'Львівська Область'),
  698740: place(698740, 'Одеса', 'PPLA', 46.48572, 30.74383, 'Одеська Область', 'Odeskyi Raion'),
  701965: place(701965, 'Приморський район', 'ADM3', 46.4725, 30.74136, 'Одеська Область'),
  703448: place(703448, 'Київ', 'PPLC', 50.45466, 30.5238, 'Місто Київ'),
  694120: place(694120, 'Shevchenkivs’kyy Rayon', 'ADM2', 50.46169, 30.48074, 'Місто Київ'),
  13543316: place(
    13543316,
    'Bilotserkivska Terytorialna Hromada',
    'ADM3',
    49.81912,
    30.122,
    'Київська область',
  ),
  703446: place(703446, 'Київська область', 'ADM1', 50.24018, 30.23163, 'Київська область'),
};
