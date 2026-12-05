import { City } from '../core/city.model';
import { cityPlace, labelCities, regionName } from './city-label';

const BASE: City = {
  id: 1,
  name: 'Київське',
  admin1: 'Миколаївська область',
  admin2: 'Баштанський район',
  country: 'Україна',
  latitude: 47,
  longitude: 32,
  timezone: 'Europe/Kyiv',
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

describe('labelCities', () => {
  it('adds the district only to cities with the same name, region and country', () => {
    const other: City = { ...BASE, id: 2, admin2: 'Миколаївська міська рада' };
    const elsewhere: City = { ...BASE, id: 3, admin1: 'Київська область', admin2: 'Х' };
    expect(labelCities([BASE, other, elsewhere])).toEqual([
      { name: 'Київське', district: 'Баштанський район', place: 'Миколаївська область, Україна' },
      {
        name: 'Київське',
        district: 'Миколаївська міська рада',
        place: 'Миколаївська область, Україна',
      },
      { name: 'Київське', district: undefined, place: 'Київська область, Україна' },
    ]);
  });

  it('normalizes the region and the district', () => {
    const city: City = { ...BASE, admin1: 'Одеська Область', admin2: 'Одеський Район' };
    const other: City = { ...city, id: 2, admin2: 'Інший Район' };
    expect(labelCities([city, other])[0]).toEqual({
      name: 'Київське',
      district: 'Одеський район',
      place: 'Одеська область, Україна',
    });
  });
});
