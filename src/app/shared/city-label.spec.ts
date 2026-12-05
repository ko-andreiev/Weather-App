import { City } from '../core/city.model';
import { cityPlace, labelCities } from './city-label';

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

describe('cityPlace', () => {
  it('joins region and country and skips missing parts', () => {
    expect(cityPlace(BASE)).toBe('Миколаївська область, Україна');
    expect(cityPlace({ country: 'США' })).toBe('США');
    expect(cityPlace({})).toBe('');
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
});
