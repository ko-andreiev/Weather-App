import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { PHOTON_API_URL, PHOTON_LIMIT, PhotonClient, toPlaceHits } from './photon-client';

describe('PhotonClient', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('asks for settlements with English names', async () => {
    const result = firstValueFrom(TestBed.inject(PhotonClient).search('Kiev'));

    const req = http.expectOne((r) => r.url === PHOTON_API_URL);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('q')).toBe('Kiev');
    expect(req.request.params.get('limit')).toBe(String(PHOTON_LIMIT));
    expect(req.request.params.get('lang')).toBe('en');
    expect(req.request.params.get('layer')).toBe('city');
    expect(req.request.params.get('osm_tag')).toBe('place');
    // A real answer, trimmed to the fields we read (plus a few we ignore).
    req.flush({
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [30.5241361, 50.4500336] },
          properties: {
            osm_key: 'place',
            osm_value: 'city',
            type: 'city',
            name: 'Kyiv',
            country: 'Ukraine',
            countrycode: 'UA',
          },
        },
      ],
    });

    expect(await result).toEqual([
      { name: 'Kyiv', latitude: 50.4500336, longitude: 30.5241361, osmPlace: 'city' },
    ]);
  });

  it('passes HTTP errors through', async () => {
    const result = firstValueFrom(TestBed.inject(PhotonClient).search('Kiev'));

    http
      .expectOne((r) => r.url === PHOTON_API_URL)
      .flush('busy', {
        status: 503,
        statusText: 'Service Unavailable',
      });

    await expect(result).rejects.toMatchObject({ status: 503 });
  });
});

describe('toPlaceHits', () => {
  it('keeps the OpenStreetMap place type and Photon order', () => {
    const hit = (name: string, osm_value: string) => ({
      geometry: { coordinates: [1, 2] },
      properties: { name, osm_value },
    });

    expect(
      toPlaceHits({
        features: [
          hit('Tokyo', 'province'),
          hit('Toki', 'city'),
          hit('Lemberg', 'town'),
          hit('Tokio', 'village'),
        ],
      }).map(({ name, osmPlace }) => [name, osmPlace]),
    ).toEqual([
      ['Tokyo', 'province'],
      ['Toki', 'city'],
      ['Lemberg', 'town'],
      ['Tokio', 'village'],
    ]);
  });

  it('skips hits without a name or coordinates', () => {
    expect(
      toPlaceHits({
        features: [
          { geometry: { coordinates: [1, 2] }, properties: { name: '  ' } },
          { geometry: {}, properties: { name: 'A' } },
          { properties: { name: 'B' } },
          {},
        ],
      }),
    ).toEqual([]);
    expect(toPlaceHits({})).toEqual([]);
  });
});
