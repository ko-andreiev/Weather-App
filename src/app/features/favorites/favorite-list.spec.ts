import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { City } from '../../core/city.model';
import { Favorites } from '../../core/favorites';
import { MemoryStorage } from '../../core/testing/memory-storage';
import { BROWSER_STORAGE } from '../../core/versioned-list-store';
import { FavoriteList } from './favorite-list';

const ODESA_UA: City = {
  id: 698740,
  name: 'Одеса',
  admin1: 'Одеська Область',
  country: 'Україна',
  latitude: 46.48572,
  longitude: 30.74383,
  timezone: 'Europe/Kyiv',
};
const ODESA_US: City = {
  ...ODESA_UA,
  id: 5527554,
  admin1: 'Техас',
  country: 'США',
  timezone: 'America/Chicago',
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
const KYIVSKE_A: City = {
  id: 11,
  name: 'Київське',
  admin1: 'Миколаївська область',
  admin2: 'Баштанський район',
  country: 'Україна',
  latitude: 47,
  longitude: 32,
  timezone: 'Europe/Kyiv',
};
const KYIVSKE_B: City = { ...KYIVSKE_A, id: 12, admin2: 'Миколаївська міська рада' };
const HRUSHIV: City = {
  id: 708008,
  name: 'Грушів',
  admin1: 'Львівська Область',
  admin2: 'Drohobytskyi Raion',
  country: 'Україна',
  countryCode: 'UA',
  latitude: 49.39,
  longitude: 23.6,
  timezone: 'Europe/Kyiv',
  featureCode: 'PPL',
};
const LVIV: City = {
  ...HRUSHIV,
  id: 702550,
  name: 'Львів',
  admin2: 'Lvivskyi Raion',
  featureCode: 'PPLA',
};

describe('FavoriteList', () => {
  let fixture: ComponentFixture<FavoriteList>;
  let favorites: Favorites;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [FavoriteList],
      providers: [provideRouter([]), { provide: BROWSER_STORAGE, useValue: new MemoryStorage() }],
    });
    favorites = TestBed.inject(Favorites);
  });

  afterEach(() => {
    document.querySelectorAll('.cdk-overlay-container').forEach((el) => (el.innerHTML = ''));
  });

  async function create(...cities: City[]): Promise<void> {
    cities.forEach((city) => favorites.add(city));
    fixture = TestBed.createComponent(FavoriteList);
    await fixture.whenStable();
  }

  function element(): HTMLElement {
    return fixture.nativeElement as HTMLElement;
  }

  function rows(): string[][] {
    return [...element().querySelectorAll('.row a')].map((link) =>
      [...link.querySelectorAll('[matListItemTitle], [matListItemLine]')].map(
        (line) => line.textContent?.trim() ?? '',
      ),
    );
  }

  function removeButtons(): HTMLButtonElement[] {
    return [...element().querySelectorAll<HTMLButtonElement>('button.remove')];
  }

  it('shows an empty state that explains how to add a city', async () => {
    await create();
    expect(element().querySelector('.row')).toBeNull();
    const empty = element().querySelector('.empty')?.textContent ?? '';
    expect(empty).toContain('Поки що немає обраних міст');
    expect(empty).toContain('Додати в обрані');
  });

  it('lists cities in the order they were added, with region and country', async () => {
    await create(TOKYO, ODESA_US, ODESA_UA);
    expect(rows()).toEqual([
      ['Токіо', 'Токіо, Японія'],
      ['Одеса', 'Техас, США'],
      ['Одеса', 'Одеська область, Україна'],
    ]);
    expect(element().querySelector('.empty')).toBeNull();
  });

  it('adds the district of an ordinary settlement, in Ukrainian, without a namesake in the list', async () => {
    await create(HRUSHIV, LVIV);
    expect(rows()).toEqual([
      ['Грушів', 'Дрогобицький район', 'Львівська область, Україна'],
      ['Львів', 'Львівська область, Україна'],
    ]);
    expect(removeButtons()[0].getAttribute('aria-label')).toBe(
      'Прибрати з обраних: Грушів, Дрогобицький район, Львівська область, Україна',
    );
  });

  it('shows the district of cities stored before the feature code was', async () => {
    await create(KYIVSKE_A, KYIVSKE_B);
    expect(rows()).toEqual([
      ['Київське', 'Баштанський район', 'Миколаївська область, Україна'],
      ['Київське', 'Миколаївська міська рада', 'Миколаївська область, Україна'],
    ]);
  });

  it('links each city to its page', async () => {
    await create(ODESA_UA, ODESA_US);
    const links = [...element().querySelectorAll('.row a')].map((a) => a.getAttribute('href'));
    expect(links).toEqual(['/city/698740', '/city/5527554']);
  });

  it('labels each remove button with the full city name', async () => {
    await create(ODESA_UA, ODESA_US);
    expect(removeButtons().map((b) => b.getAttribute('aria-label'))).toEqual([
      'Прибрати з обраних: Одеса, Одеська область, Україна',
      'Прибрати з обраних: Одеса, Техас, США',
    ]);
  });

  it('removes a city, moves focus to the next row and offers to put it back', async () => {
    await create(TOKYO, ODESA_US, ODESA_UA);
    removeButtons()[1].click();
    await fixture.whenStable();

    expect(favorites.list()).toEqual([TOKYO, ODESA_UA]);
    expect(rows().map(([name, place]) => `${name} (${place})`)).toEqual([
      'Токіо (Токіо, Японія)',
      'Одеса (Одеська область, Україна)',
    ]);
    expect(document.activeElement).toBe(removeButtons()[1]);

    const snackBar = document.querySelector('mat-snack-bar-container');
    expect(snackBar?.textContent).toContain('«Одеса» прибрано з обраних');
    snackBar?.querySelector('button')?.click();
    await fixture.whenStable();
    expect(favorites.list().map((city) => city.id)).toEqual([TOKYO.id, ODESA_US.id, ODESA_UA.id]);
  });

  it('shows the empty state after removing the last city and focuses it', async () => {
    await create(TOKYO);
    removeButtons()[0].click();
    await fixture.whenStable();
    expect(favorites.list()).toEqual([]);
    expect(document.activeElement).toBe(element().querySelector('.empty'));
  });

  it('updates when favorites change elsewhere (city page, another tab)', async () => {
    await create(TOKYO);
    favorites.add(ODESA_UA);
    await fixture.whenStable();
    expect(rows()).toHaveLength(2);
  });

  describe('favorites that could not be read', () => {
    beforeEach(() => {
      const storage = new MemoryStorage();
      storage.setItem('weather.favorites', '{not json');
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        imports: [FavoriteList],
        providers: [provideRouter([]), { provide: BROWSER_STORAGE, useValue: storage }],
      });
      favorites = TestBed.inject(Favorites);
    });

    it('says so above the empty list until a city is added', async () => {
      await create();
      const note = element().querySelector('.unreadable');
      expect(note?.getAttribute('role')).toBe('status');
      expect(note?.textContent).toContain('Не вдалося прочитати збережені обрані міста');
      expect(element().querySelector('.empty')).not.toBeNull();

      favorites.add(TOKYO);
      await fixture.whenStable();
      expect(element().querySelector('.unreadable')).toBeNull();
    });
  });

  it('shows no such note for readable favorites', async () => {
    await create(TOKYO);
    expect(element().querySelector('.unreadable')).toBeNull();
  });
});
