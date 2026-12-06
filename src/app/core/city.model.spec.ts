import { City, parseStoredCity } from './city.model';

const ODESA_UA: City = {
  id: 698740,
  name: 'Одеса',
  admin1: 'Одеська Область',
  country: 'Україна',
  countryCode: 'UA',
  latitude: 46.48572,
  longitude: 30.74383,
  timezone: 'Europe/Kyiv',
};
const TOKYO: City = {
  id: 1850147,
  name: 'Токіо',
  admin1: 'Токіо',
  country: 'Японія',
  latitude: 35.6895,
  longitude: 139.69171,
  timezone: 'Asia/Tokyo',
};

describe('parseStoredCity', () => {
  it('reads a full city and drops empty optional fields', () => {
    expect(parseStoredCity({ ...ODESA_UA, admin2: '', extra: 1 })).toEqual(ODESA_UA);
  });

  it('reads the feature code, and a city stored before it was (schema version 1 either way)', () => {
    expect(parseStoredCity({ ...ODESA_UA, featureCode: 'PPLA' })).toEqual({
      ...ODESA_UA,
      featureCode: 'PPLA',
    });
    expect(parseStoredCity(ODESA_UA)?.featureCode).toBeUndefined();
    expect(parseStoredCity({ ...ODESA_UA, featureCode: 7 })?.featureCode).toBeUndefined();
  });

  it.each([
    null,
    'Одеса',
    {},
    { ...TOKYO, id: '1850147' },
    { ...TOKYO, id: 0 },
    { ...TOKYO, id: 1.5 },
    { ...TOKYO, name: '' },
    { ...TOKYO, latitude: null },
    { ...TOKYO, longitude: 'east' },
    { ...TOKYO, timezone: undefined },
  ])('rejects %j', (raw) => {
    expect(parseStoredCity(raw)).toBeNull();
  });
});
