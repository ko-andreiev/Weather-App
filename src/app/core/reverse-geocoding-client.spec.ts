import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import {
  REVERSE_GEOCODING_API_URL,
  ReverseGeocodingClient,
  containingPlaceIds,
  placeNames,
} from './reverse-geocoding-client';
import {
  COUNTRYSIDE_REPLY,
  KYIV_REPLY,
  LVIV_REPLY,
  ODESA_REPLY,
  TOKYO_REPLY,
} from './reverse-geocoding.fixtures';

describe('placeNames', () => {
  it('lists city, then locality', () => {
    expect(placeNames({ city: 'Токіо', locality: 'Район Шібуя' })).toEqual([
      'Токіо',
      'Район Шібуя',
    ]);
    expect(placeNames({ city: 'Білоцерківський район', locality: 'Біла Церква' })).toEqual([
      'Білоцерківський район',
      'Біла Церква',
    ]);
  });

  it('skips blank and missing names and duplicates', () => {
    expect(placeNames({ city: '', locality: 'Атлантичний океан' })).toEqual(['Атлантичний океан']);
    expect(placeNames({ city: ' Київ ', locality: 'Київ' })).toEqual(['Київ']);
    expect(placeNames({})).toEqual([]);
  });
});

describe('containingPlaceIds', () => {
  it('lists the places in a district-split city smallest first, the city right after its district', () => {
    // Галицький район (Львів), Львів, Львівська міська рада, Львівський район, Львівська область.
    expect(containingPlaceIds(LVIV_REPLY)).toEqual([703236, 702550, 9290819, 12189514, 702549]);
  });

  it('takes places from informative too', () => {
    // Приморський район, Одеса (informative), Одеський район, Одеська область.
    expect(containingPlaceIds(ODESA_REPLY)).toEqual([701965, 698740, 12189513, 698738]);
  });

  it('skips duplicates, entries without an id, the country and everything above it', () => {
    expect(containingPlaceIds(KYIV_REPLY)).toEqual([694120, 703448]);
    expect(containingPlaceIds(COUNTRYSIDE_REPLY)).toEqual([13543316, 712541, 703446]);
    // Shibuya, the prefecture, the city, Honshu; not Japan or Asia.
    expect(containingPlaceIds(TOKYO_REPLY)).toEqual([11808021, 1850144, 1850147, 1862185]);
  });

  it('returns nothing without a hierarchy', () => {
    expect(containingPlaceIds({ city: 'Київ' })).toEqual([]);
    expect(containingPlaceIds({ localityInfo: {} })).toEqual([]);
  });
});

describe('ReverseGeocodingClient', () => {
  let client: ReverseGeocodingClient;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    client = TestBed.inject(ReverseGeocodingClient);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('asks BigDataCloud for the place at the given coordinates, names in Ukrainian', async () => {
    const result = firstValueFrom(client.place({ latitude: 49.84, longitude: 24.03 }));

    const req = http.expectOne((r) => r.url === REVERSE_GEOCODING_API_URL);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('latitude')).toBe('49.84');
    expect(req.request.params.get('longitude')).toBe('24.03');
    expect(req.request.params.get('localityLanguage')).toBe('uk');
    req.flush({ ...LVIV_REPLY, countryName: 'Україна' });

    expect(await result).toEqual({
      geonameIds: [703236, 702550, 9290819, 12189514, 702549],
      names: ['Львівський район', 'Галицький район (Львів)'],
    });
  });

  it('passes HTTP errors through', async () => {
    const result = firstValueFrom(client.place({ latitude: 50.45, longitude: 30.52 }));

    http
      .expectOne((r) => r.url === REVERSE_GEOCODING_API_URL)
      .flush('limit', { status: 429, statusText: 'Too Many Requests' });

    await expect(result).rejects.toBeInstanceOf(HttpErrorResponse);
  });
});
