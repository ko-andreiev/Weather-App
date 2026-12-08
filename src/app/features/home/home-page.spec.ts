import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { City } from '../../core/city.model';
import { CitySuggestion } from '../../core/city-suggestion';
import { Favorites } from '../../core/favorites';
import { currentWeatherStub } from '../../core/testing/current-weather-stub';
import { MemoryStorage } from '../../core/testing/memory-storage';
import { BROWSER_STORAGE } from '../../core/versioned-list-store';
import { HomePage } from './home-page';

const KYIV: City = {
  id: 703448,
  name: 'Київ',
  admin1: 'Місто Київ',
  country: 'Україна',
  latitude: 50.45466,
  longitude: 30.5238,
  timezone: 'Europe/Kyiv',
};

/** Stands in for the geolocation lookup: the test decides when and what it finds. */
class FakeCitySuggestion {
  readonly found = signal<City | null>(null);
  readonly declined = signal(false);
  readonly city = computed(() => (this.declined() ? null : this.found()));
  starts = 0;

  start(): void {
    this.starts++;
  }

  decline(): void {
    this.declined.set(true);
  }
}

describe('HomePage', () => {
  let suggestion: FakeCitySuggestion;
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    suggestion = new FakeCitySuggestion();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: '', component: HomePage },
          { path: 'city/:id', children: [] },
        ]),
        provideHttpClient(withInterceptors([currentWeatherStub])),
        provideHttpClientTesting(),
        { provide: BROWSER_STORAGE, useValue: new MemoryStorage() },
        { provide: CitySuggestion, useValue: suggestion },
      ],
    });
    harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/', HomePage);
  });

  function element(): HTMLElement {
    return harness.routeNativeElement as HTMLElement;
  }

  function card(): HTMLElement | null {
    return element().querySelector('app-city-suggestion-card');
  }

  function searchInput(): HTMLInputElement {
    return element().querySelector('input[type="search"]') as HTMLInputElement;
  }

  async function find(city: City | null): Promise<void> {
    suggestion.found.set(city);
    await harness.fixture.whenStable();
  }

  it('starts the lookup when opened', () => {
    expect(suggestion.starts).toBe(1);
  });

  it('shows nothing until a city is found (denied permission, failed lookup)', async () => {
    await find(null);

    expect(card()).toBeNull();
    expect(searchInput()).not.toBeNull();
  });

  it('suggests the city found, with region and country, below the search', async () => {
    await find(KYIV);

    const lines = [...(card()?.querySelectorAll('p') ?? [])].map((p) => p.textContent?.trim());
    expect(lines).toEqual(['Схоже, ви тут:', 'Київ', 'Місто Київ, Україна']);
    const order = card()?.compareDocumentPosition(searchInput()) ?? 0;
    expect(order & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();
  });

  it('adds the district for an ordinary settlement', async () => {
    await find({
      ...KYIV,
      id: 708008,
      name: 'Грушів',
      admin1: 'Львівська Область',
      admin2: 'Drohobytskyi Raion',
      countryCode: 'UA',
      featureCode: 'PPL',
    });

    const lines = [...(card()?.querySelectorAll('p') ?? [])].map((p) => p.textContent?.trim());
    expect(lines).toEqual([
      'Схоже, ви тут:',
      'Грушів',
      'Дрогобицький район, Львівська область, Україна',
    ]);
  });

  it('shows the weather now in the suggested city', async () => {
    await find(KYIV);

    expect(card()?.querySelector('.temperature')?.textContent?.trim()).toBe('5°');
    expect(card()?.querySelector('.condition')?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      'Хмарно · відчувається як 3°',
    );
  });

  it('shows no card for a city that is already a favorite, and marks its tile «Ви тут»', async () => {
    TestBed.inject(Favorites).add(KYIV);
    await find(KYIV);

    expect(card()).toBeNull();
    const here = element().querySelector('app-favorite-list .row .here');
    expect(here?.textContent?.trim()).toBe('Ви тут');
  });

  it('drops the «Ви тут» mark after «Ні»', async () => {
    TestBed.inject(Favorites).add(KYIV);
    await find(KYIV);
    suggestion.decline();
    await harness.fixture.whenStable();

    expect(element().querySelector('app-favorite-list .here')).toBeNull();
  });

  it('«Показати погоду» links to the city page', async () => {
    await find(KYIV);

    const link = card()?.querySelector('a');
    expect(link?.textContent?.trim()).toBe('Показати погоду');
    expect(link?.getAttribute('href')).toBe('/city/703448');
  });

  it('opens the city page only when the user taps «Показати погоду»', async () => {
    await find(KYIV);
    const router = TestBed.inject(Router);
    expect(router.url).toBe('/');

    card()?.querySelector('a')?.click();
    await harness.fixture.whenStable();

    expect(router.url).toBe('/city/703448');
  });

  it('«Ні» hides the card', async () => {
    await find(KYIV);

    const no = [...(card()?.querySelectorAll('button') ?? [])].find(
      (button) => button.textContent?.trim() === 'Ні',
    );
    no?.click();
    await harness.fixture.whenStable();

    expect(suggestion.declined()).toBe(true);
    expect(card()).toBeNull();
  });

  it('holds a suggestion back while the search field is focused, so the field does not jump', async () => {
    searchInput().dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    await find(KYIV);

    expect(card()).toBeNull();

    searchInput().dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    await harness.fixture.whenStable();

    expect(card()).not.toBeNull();
  });

  it('keeps a card already shown when the user starts searching', async () => {
    await find(KYIV);

    searchInput().dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    await harness.fixture.whenStable();

    expect(card()).not.toBeNull();
  });

  it('holds a suggestion back while search results are shown', async () => {
    await harness.navigateByUrl('/?q=Одеса', HomePage);
    await find(KYIV);

    expect(card()).toBeNull();
  });

  describe('the «Вперше тут?» note', () => {
    function intro(): HTMLElement | null {
      return element().querySelector('app-intro-card section');
    }

    function button(text: string): HTMLButtonElement | undefined {
      return [...(intro()?.querySelectorAll('button') ?? [])].find(
        (b) => b.textContent?.trim() === text,
      );
    }

    afterEach(() => {
      document.querySelectorAll('.cdk-overlay-container').forEach((el) => (el.innerHTML = ''));
    });

    it('explains the app to a new user', () => {
      expect(intro()?.textContent).toContain('Вперше тут?');
      expect(intro()?.textContent).toContain('час, на який він актуальний');
    });

    it('«Як це працює» opens the help', async () => {
      button('Як це працює')?.click();
      // The dialog loads on first use.
      await vi.waitFor(() => expect(document.querySelector('mat-dialog-container')).not.toBeNull());
      await harness.fixture.whenStable();

      const dialog = document.querySelector('mat-dialog-container');
      expect(dialog?.textContent).toContain('Як користуватися');
      expect(dialog?.querySelectorAll('li')).toHaveLength(6);
    });

    it('«Зрозуміло» closes it for good', async () => {
      button('Зрозуміло')?.click();
      await harness.fixture.whenStable();

      expect(intro()).toBeNull();
      const stored = TestBed.inject(BROWSER_STORAGE)?.getItem('weather.dismissedHints');
      expect(JSON.parse(stored ?? '')).toEqual({ version: 1, items: ['intro'] });
    });
  });
});
