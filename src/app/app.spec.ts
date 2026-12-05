import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { App } from './app';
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

  it('redirects unknown URLs home', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/nope/at/all', HomePage);
    expect(TestBed.inject(Router).url).toBe('/');
  });
});
