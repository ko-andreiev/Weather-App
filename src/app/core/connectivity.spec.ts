import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { TimeoutError, firstValueFrom } from 'rxjs';
import { CONNECTIVITY_PROBE_URL, Connectivity, PROBE_TIMEOUT_MS } from './connectivity';

describe('Connectivity', () => {
  let connectivity: Connectivity;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    connectivity = TestBed.inject(Connectivity);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    vi.restoreAllMocks();
  });

  const NO_SERVER = new HttpErrorResponse({ status: 0 });

  function expectProbe() {
    const req = http.expectOne((r) => r.url === CONNECTIVITY_PROBE_URL);
    expect(req.request.method).toBe('HEAD');
    expect(req.request.params.get('ngsw-bypass')).toBe('true');
    expect(req.request.cache).toBe('no-store');
    expect(req.request.timeout).toBe(PROBE_TIMEOUT_MS);
    return req;
  }

  it.each([400, 429, 500, 502, 503])(
    'treats HTTP %i as the weather service failing',
    async (status) => {
      const kind = await firstValueFrom(connectivity.classify(new HttpErrorResponse({ status })));
      expect(kind).toBe('unavailable');
      http.expectNone(() => true);
    },
  );

  it('treats an unreadable response as the weather service failing', async () => {
    expect(await firstValueFrom(connectivity.classify(new TypeError('Bad JSON')))).toBe(
      'unavailable',
    );
  });

  it("follows the browser's offline flag through the online and offline events", () => {
    const onLine = vi.spyOn(navigator, 'onLine', 'get');
    expect(connectivity.online()).toBe(true);

    onLine.mockReturnValue(false);
    window.dispatchEvent(new Event('offline'));
    expect(connectivity.online()).toBe(false);

    onLine.mockReturnValue(true);
    expect(connectivity.online()).toBe(false);
    expect(connectivity.recheck()).toBe(true);
    expect(connectivity.online()).toBe(true);

    onLine.mockReturnValue(false);
    window.dispatchEvent(new Event('online'));
    expect(connectivity.online()).toBe(false);
  });

  it('says offline without a probe when the browser is offline', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    expect(await firstValueFrom(connectivity.classify(NO_SERVER))).toBe('offline');
    http.expectNone(() => true);
  });

  it('blames the weather service when it is unreachable but our own server answers', async () => {
    const kind = firstValueFrom(connectivity.classify(NO_SERVER));
    expectProbe().flush('');
    expect(await kind).toBe('unavailable');
  });

  it('counts any HTTP answer from our own server as being online', async () => {
    const kind = firstValueFrom(connectivity.classify(NO_SERVER));
    expectProbe().flush(null, { status: 404, statusText: 'Not Found' });
    expect(await kind).toBe('unavailable');
  });

  it('probes on 504, which the service worker answers when a request fails offline', async () => {
    const offline = firstValueFrom(
      connectivity.classify(new HttpErrorResponse({ status: 504, statusText: 'Gateway Timeout' })),
    );
    expectProbe().error(new ProgressEvent('error'));
    expect(await offline).toBe('offline');

    const gatewayTimeout = firstValueFrom(
      connectivity.classify(new HttpErrorResponse({ status: 504, statusText: 'Gateway Timeout' })),
    );
    expectProbe().flush('');
    expect(await gatewayTimeout).toBe('unavailable');
  });

  it('probes when an RxJS timeout() gave up waiting (e.g. the city search)', async () => {
    const kind = firstValueFrom(connectivity.classify(new TimeoutError()));
    expectProbe().error(new ProgressEvent('error'));
    expect(await kind).toBe('offline');
  });

  it('says offline when our own server cannot be reached either', async () => {
    const kind = firstValueFrom(connectivity.classify(NO_SERVER));
    expectProbe().error(new ProgressEvent('error'));
    expect(await kind).toBe('offline');
  });
});
