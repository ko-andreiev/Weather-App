import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { App } from './app';
import { TemperatureUnitPreference } from './core/temperature-unit-preference';
import { MemoryStorage } from './core/testing/memory-storage';
import { BROWSER_STORAGE } from './core/versioned-list-store';
import { provideIcons } from './shared/icons';
import { routes } from './app.routes';
import { CityPage } from './features/city/city-page';
import { HomePage } from './features/home/home-page';

describe('App', () => {
  let storage: MemoryStorage;

  beforeEach(() => {
    storage = new MemoryStorage();
    TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes), { provide: BROWSER_STORAGE, useValue: storage }],
    });
  });

  it('switches temperatures between °C and °F from the header and remembers the choice', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const header = (fixture.nativeElement as HTMLElement).querySelector('header');
    const group = header?.querySelector('[aria-label="Одиниці температури"]');
    const button = (label: string) =>
      group?.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);
    const celsius = button('Градуси Цельсія');
    const fahrenheit = button('Градуси Фаренгейта');
    expect(celsius?.textContent?.trim()).toBe('°C');
    expect(fahrenheit?.textContent?.trim()).toBe('°F');
    expect(celsius?.getAttribute('aria-checked')).toBe('true');

    fahrenheit?.click();
    await fixture.whenStable();
    expect(fahrenheit?.getAttribute('aria-checked')).toBe('true');
    expect(celsius?.getAttribute('aria-checked')).toBe('false');
    expect(TestBed.inject(TemperatureUnitPreference).unit()).toBe('fahrenheit');
    expect(JSON.parse(storage.getItem('weather.temperatureUnit') ?? '')).toEqual({
      version: 1,
      items: ['fahrenheit'],
    });
  });

  it('renders the header with a link home', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const brand = (fixture.nativeElement as HTMLElement).querySelector('header .brand');
    expect(brand?.textContent).toContain('Погода');
    expect(brand?.getAttribute('href')).toBe('/');
  });

  it('opens the help from «?» in the header', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const help = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      'header button[aria-label="Як користуватися"]',
    );
    help?.click();
    // The dialog loads on first use.
    await vi.waitFor(() => expect(document.querySelector('mat-dialog-container')).not.toBeNull());
    await fixture.whenStable();

    expect(document.querySelector('mat-dialog-container')?.textContent).toContain(
      'Як користуватися',
    );
  });
});

describe('routes', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes, withComponentInputBinding()),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
  });

  it('shows the home page at /', async () => {
    const harness = await RouterTestingHarness.create();
    const page = await harness.navigateByUrl('/', HomePage);
    expect(page).toBeInstanceOf(HomePage);
  });

  it('shows the city page for /city/:id and binds the id', async () => {
    const harness = await RouterTestingHarness.create();
    const page = await harness.navigateByUrl('/city/698740', CityPage);
    expect(page.id()).toBe(698740);
  });

  describe('the offline banner', () => {
    beforeEach(() => {
      vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
      TestBed.configureTestingModule({ providers: [provideIcons()] });
    });
    afterEach(() => vi.restoreAllMocks());

    /** Not `whenStable()`: the city page keeps its city lookup open. */
    async function bannerText(url: string): Promise<string> {
      const fixture = TestBed.createComponent(App);
      await TestBed.inject(Router).navigateByUrl(url);
      TestBed.tick();
      const banner = (fixture.nativeElement as HTMLElement).querySelector('app-offline-banner');
      return banner?.textContent ?? '';
    }

    it('shows on the home page while offline', async () => {
      expect(await bannerText('/')).toContain("Немає з'єднання з інтернетом");
    });

    it('stays hidden on the city page, which has its own notice', async () => {
      expect(await bannerText('/city/698740')).toBe('');
    });
  });

  it('redirects unknown URLs home', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/nope/at/all', HomePage);
    expect(TestBed.inject(Router).url).toBe('/');
  });
});
