import { City } from '../core/city.model';
import {
  cityDistrict,
  cityLabel,
  cityPlace,
  cityPlaceWithDistrict,
  regionName,
} from './city-label';

const BASE: City = {
  id: 1,
  name: 'Київське',
  admin1: 'Миколаївська область',
  admin2: 'Баштанський район',
  country: 'Україна',
  countryCode: 'UA',
  latitude: 47,
  longitude: 32,
  timezone: 'Europe/Kyiv',
  featureCode: 'PPL',
};

// Real Open-Meteo results for «Грушів» (issue #25): two villages in Львівська область.
const HRUSHIV_DROHOBYCH: City = {
  id: 708008,
  name: 'Грушів',
  admin1: 'Львівська Область',
  admin2: 'Drohobytskyi Raion',
  country: 'Україна',
  countryCode: 'UA',
  latitude: 49.39,
  longitude: 23.6,
  timezone: 'Europe/Kyiv',
  featureCode: 'PPL',
};
const HRUSHIV_YAVORIV: City = {
  ...HRUSHIV_DROHOBYCH,
  id: 708006,
  name: 'Hrushiv',
  admin2: 'Yavorivskyi Raion',
};
const LVIV: City = {
  ...HRUSHIV_DROHOBYCH,
  id: 702550,
  name: 'Львів',
  admin2: 'Lvivskyi Raion',
  featureCode: 'PPLA',
};

describe('regionName', () => {
  it('writes the generic word in lower case, as Ukrainian spelling wants', () => {
    expect(regionName('Львівська Область')).toBe('Львівська область');
    expect(regionName('Пермський Край')).toBe('Пермський край');
    expect(regionName('Баштанський Район')).toBe('Баштанський район');
  });

  it('keeps a capital at the start and other names as they are', () => {
    expect(regionName('Місто Київ')).toBe('Місто Київ');
    expect(regionName('Миколаївська область')).toBe('Миколаївська область');
    expect(regionName('Автономна Республіка Крим')).toBe('Автономна Республіка Крим');
    expect(regionName('Техас')).toBe('Техас');
    expect(regionName('Областний')).toBe('Областний');
  });
});

describe('cityPlace', () => {
  it('joins region and country and skips missing parts', () => {
    expect(cityPlace(BASE)).toBe('Миколаївська область, Україна');
    expect(cityPlace({ country: 'США' })).toBe('США');
    expect(cityPlace({})).toBe('');
  });

  it('normalizes the region as Open-Meteo writes it', () => {
    expect(cityPlace({ admin1: 'Львівська Область', country: 'Україна' })).toBe(
      'Львівська область, Україна',
    );
  });
});

describe('cityDistrict', () => {
  it('tells apart same-named villages in one region, in Ukrainian (#25)', () => {
    expect(cityDistrict(HRUSHIV_DROHOBYCH)).toBe('Дрогобицький район');
    expect(cityDistrict(HRUSHIV_YAVORIV)).toBe('Яворівський район');
  });

  it('is shown for an ordinary settlement even without a namesake', () => {
    expect(cityDistrict(BASE)).toBe('Баштанський район');
    expect(cityDistrict({ ...BASE, featureCode: 'PPLL' })).toBe('Баштанський район');
  });

  it('is not shown for a capital or an administrative centre', () => {
    expect(cityDistrict(LVIV)).toBeUndefined();
    expect(cityDistrict({ ...BASE, featureCode: 'PPLC' })).toBeUndefined();
    expect(cityDistrict({ ...BASE, featureCode: 'PPLA2' })).toBeUndefined();
    expect(cityDistrict({ ...BASE, featureCode: 'PPLA4' })).toBeUndefined();
  });

  it('is shown for a city stored before its feature code was', () => {
    expect(cityDistrict({ ...HRUSHIV_DROHOBYCH, featureCode: undefined })).toBe(
      'Дрогобицький район',
    );
  });

  it('is missing when Open-Meteo has none or it repeats the name', () => {
    expect(cityDistrict({ ...BASE, admin2: undefined })).toBeUndefined();
    expect(cityDistrict({ ...BASE, admin2: 'Київське' })).toBeUndefined();
  });

  it('normalizes a Cyrillic district and keeps other ones as they are', () => {
    expect(cityDistrict({ ...BASE, admin2: 'Роздільнянський Район' })).toBe(
      'Роздільнянський район',
    );
    expect(cityDistrict({ ...BASE, admin2: 'Stryys’ka Mis’krada' })).toBe('Stryys’ka Mis’krada');
    expect(cityDistrict({ ...BASE, admin2: 'McHenry County', countryCode: 'US' })).toBe(
      'McHenry County',
    );
  });
});

describe('cityLabel', () => {
  it('gives name, district and region', () => {
    expect(cityLabel(HRUSHIV_DROHOBYCH)).toEqual({
      name: 'Грушів',
      district: 'Дрогобицький район',
      place: 'Львівська область, Україна',
    });
    expect(cityLabel(LVIV)).toEqual({
      name: 'Львів',
      district: undefined,
      place: 'Львівська область, Україна',
    });
  });
});

describe('cityPlaceWithDistrict', () => {
  it('puts the district before region and country', () => {
    expect(cityPlaceWithDistrict(HRUSHIV_DROHOBYCH)).toBe(
      'Дрогобицький район, Львівська область, Україна',
    );
    expect(cityPlaceWithDistrict(LVIV)).toBe('Львівська область, Україна');
    expect(cityPlaceWithDistrict({ ...BASE, admin1: undefined, country: undefined })).toBe(
      'Баштанський район',
    );
  });
});
