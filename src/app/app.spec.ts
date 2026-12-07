import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { App } from './app';
import { provideIcons } from './shared/icons';
import { routes } from './app.routes';
import { CityPage } from './features/city/city-page';
import { HomePage } from './features/home/home-page';

describe('App', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes)],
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
