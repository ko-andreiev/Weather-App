import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import {
  REVERSE_GEOCODING_API_URL,
  ReverseGeocodingClient,
  placeNames,
} from './reverse-geocoding-client';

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

  it('asks BigDataCloud for Ukrainian names at the given coordinates', async () => {
    const result = firstValueFrom(client.placeNames({ latitude: 50.45, longitude: 30.52 }));

    const req = http.expectOne((r) => r.url === REVERSE_GEOCODING_API_URL);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('latitude')).toBe('50.45');
    expect(req.request.params.get('longitude')).toBe('30.52');
    expect(req.request.params.get('localityLanguage')).toBe('uk');
    req.flush({ city: 'Київ', locality: 'Шевченківський район', countryName: 'Україна' });

    expect(await result).toEqual(['Київ', 'Шевченківський район']);
  });

  it('passes HTTP errors through', async () => {
    const result = firstValueFrom(client.placeNames({ latitude: 50.45, longitude: 30.52 }));

    http
      .expectOne((r) => r.url === REVERSE_GEOCODING_API_URL)
      .flush('limit', { status: 429, statusText: 'Too Many Requests' });

    await expect(result).rejects.toBeInstanceOf(HttpErrorResponse);
  });
});
