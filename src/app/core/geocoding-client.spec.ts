import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { City, GeocodingApiLocation } from './city.model';
import { GEOCODING_API_URL, GeocodingClient } from './geocoding-client';

const ODESA_UA: GeocodingApiLocation = {
  id: 698740,
  name: 'Одеса',
  latitude: 46.48572,
  longitude: 30.74383,
  timezone: 'Europe/Kyiv',
  country: 'Україна',
  country_code: 'UA',
  admin1: 'Одеська Область',
  admin2: 'Одеський район',
  feature_code: 'PPLA',
  population: 1010537,
};
const ODESA_US: GeocodingApiLocation = {
  id: 5527554,
  name: 'Одеса',
  latitude: 31.84568,
  longitude: -102.36764,
  timezone: 'America/Chicago',
  country: 'США',
  country_code: 'US',
  admin1: 'Техас',
};
const ODESA_UA_CITY: City = {
  id: 698740,
  name: 'Одеса',
  admin1: 'Одеська Область',
  admin2: 'Одеський район',
  country: 'Україна',
  countryCode: 'UA',
  latitude: 46.48572,
  longitude: 30.74383,
  timezone: 'Europe/Kyiv',
  featureCode: 'PPLA',
  population: 1010537,
};

describe('GeocodingClient', () => {
  let client: GeocodingClient;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    client = TestBed.inject(GeocodingClient);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  describe('search', () => {
    it('asks for Ukrainian names and returns every match with regions and country', async () => {
      const result = firstValueFrom(client.search('  Одеса '));

      const req = http.expectOne((r) => r.url === `${GEOCODING_API_URL}/search`);
      expect(req.request.method).toBe('GET');
      expect(req.request.params.get('name')).toBe('Одеса');
      expect(req.request.params.get('language')).toBe('uk');
      expect(req.request.params.get('count')).toBe('10');
      expect(req.request.params.get('format')).toBe('json');
      req.flush({ results: [ODESA_UA, ODESA_US], generationtime_ms: 0.2 });

      const cities = await result;
      expect(cities).toEqual([
        ODESA_UA_CITY,
        expect.objectContaining({ id: 5527554, admin1: 'Техас', country: 'США' }),
      ]);
    });

    it('passes a custom count', () => {
      client.search('Kyiv', 5).subscribe();
      const req = http.expectOne((r) => r.url === `${GEOCODING_API_URL}/search`);
      expect(req.request.params.get('count')).toBe('5');
      req.flush({});
    });

    it('returns [] when Open-Meteo omits results (nothing found)', async () => {
      const result = firstValueFrom(client.search('zzzqqq'));
      http.expectOne((r) => r.url === `${GEOCODING_API_URL}/search`).flush({});
      expect(await result).toEqual([]);
    });

    it('returns [] for a blank query without a request', async () => {
      expect(await firstValueFrom(client.search('   '))).toEqual([]);
      http.expectNone(() => true);
    });

    it('passes server errors through', async () => {
      const result = firstValueFrom(client.search('Київ'));
      http
        .expectOne((r) => r.url === `${GEOCODING_API_URL}/search`)
        .flush(null, { status: 503, statusText: 'Service Unavailable' });
      await expect(result).rejects.toMatchObject({ status: 503 });
    });

    it('passes network errors through', async () => {
      const result = firstValueFrom(client.search('Київ'));
      http
        .expectOne((r) => r.url === `${GEOCODING_API_URL}/search`)
        .error(new ProgressEvent('error'));
      await expect(result).rejects.toMatchObject({ status: 0 });
    });
  });

  describe('getById', () => {
    it('restores the full city from its id', async () => {
      const result = firstValueFrom(client.getById(698740));

      const req = http.expectOne((r) => r.url === `${GEOCODING_API_URL}/get`);
      expect(req.request.params.get('id')).toBe('698740');
      expect(req.request.params.get('language')).toBe('uk');
      req.flush(ODESA_UA);

      expect(await result).toEqual(ODESA_UA_CITY);
    });

    it('returns null for an unknown id (Open-Meteo answers 400)', async () => {
      const result = firstValueFrom(client.getById(999999999));
      http
        .expectOne((r) => r.url === `${GEOCODING_API_URL}/get`)
        .flush(
          { error: true, reason: 'Location ID not found.' },
          { status: 400, statusText: 'Bad Request' },
        );
      expect(await result).toBeNull();
    });

    it.each([Number.NaN, 0, -5, 1.5])('returns null for id %s without a request', async (id) => {
      expect(await firstValueFrom(client.getById(id))).toBeNull();
      http.expectNone(() => true);
    });

    it('passes other errors through', async () => {
      const result = firstValueFrom(client.getById(698740));
      http
        .expectOne((r) => r.url === `${GEOCODING_API_URL}/get`)
        .flush(null, { status: 500, statusText: 'Server Error' });
      await expect(result).rejects.toMatchObject({ status: 500 });
    });
  });
});
