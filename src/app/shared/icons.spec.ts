import { TestBed } from '@angular/core/testing';
import { MatIconRegistry } from '@angular/material/icon';
import { firstValueFrom } from 'rxjs';
import appTemplate from '../app.html' with { loader: 'text' };
import cityPageTemplate from '../features/city/city-page.html' with { loader: 'text' };
import dayPageTemplate from '../features/city/day-page.html' with { loader: 'text' };
import forecastNoticeTemplate from '../features/city/forecast-notice.html' with { loader: 'text' };
import loadMessageTemplate from '../features/city/load-message.html' with { loader: 'text' };
import favoriteListTemplate from '../features/favorites/favorite-list.html' with { loader: 'text' };
import citySuggestionCardTemplate from '../features/home/city-suggestion-card.html' with {
  loader: 'text',
};
import helpDialogTemplate from '../features/help/help-dialog.html' with { loader: 'text' };
import { HELP_STEPS } from '../features/help/help-dialog';
import homePageTemplate from '../features/home/home-page.html' with { loader: 'text' };
import introCardTemplate from '../features/home/intro-card.html' with { loader: 'text' };
import citySearchTemplate from '../features/search/city-search.html' with { loader: 'text' };
import { ICON_NAMES, provideIcons } from './icons';
import { WEATHER_CODES, describeWeather } from './weather-code';

/** Every component template in the app. Add a new template here. */
const TEMPLATES: Readonly<Record<string, string>> = {
  'app.html': appTemplate,
  'city-page.html': cityPageTemplate,
  'day-page.html': dayPageTemplate,
  'forecast-notice.html': forecastNoticeTemplate,
  'load-message.html': loadMessageTemplate,
  'favorite-list.html': favoriteListTemplate,
  'city-suggestion-card.html': citySuggestionCardTemplate,
  'help-dialog.html': helpDialogTemplate,
  'home-page.html': homePageTemplate,
  'intro-card.html': introCardTemplate,
  'city-search.html': citySearchTemplate,
};

/** `<mat-icon …>`, up to its own end: "/>" or "></mat-icon>" with whatever is in between. */
const MAT_ICON = /<mat-icon\b([^>]*?)(\/>|>([\s\S]*?)<\/mat-icon>)/g;
/** `svgIcon="name"`. */
const STATIC_NAME = /(?:^|\s)svgIcon="([^"]*)"/;
/** `[svgIcon]="expression"`; the quoted names inside it ('star_filled'). */
const BOUND_NAME = /\[svgIcon\]="([^"]*)"/;
const QUOTED = /'([^']*)'/g;

interface IconTag {
  readonly template: string;
  readonly tag: string;
  readonly attributes: string;
  readonly content: string | undefined;
}

function iconTags(): IconTag[] {
  return Object.entries(TEMPLATES).flatMap(([template, html]) =>
    [...html.matchAll(MAT_ICON)].map((match) => ({
      template,
      tag: match[0],
      attributes: match[1],
      content: match[3],
    })),
  );
}

/** Names written in templates; names from component data are covered by their types. */
function templateIconNames(): string[] {
  return iconTags().flatMap(({ attributes }) => {
    const name = STATIC_NAME.exec(attributes)?.[1];
    const bound = BOUND_NAME.exec(attributes)?.[1];
    return [
      ...(name === undefined ? [] : [name]),
      ...(bound === undefined ? [] : [...bound.matchAll(QUOTED)].map((match) => match[1])),
    ];
  });
}

function weatherIconNames(): string[] {
  return [
    ...Object.values(WEATHER_CODES).flatMap((entry) =>
      entry.nightIcon ? [entry.icon, entry.nightIcon] : [entry.icon],
    ),
    describeWeather(-1).icon,
  ];
}

/** Icons named in component data. */
function dataIconNames(): string[] {
  return HELP_STEPS.map((step) => step.icon);
}

describe('icons', () => {
  it('finds the icons in the templates', () => {
    expect(iconTags().length).toBeGreaterThan(10);
    expect(templateIconNames()).toEqual(expect.arrayContaining(['star', 'star_filled']));
  });

  it('uses only SVG icons in templates, never ligature text', () => {
    for (const { template, tag, attributes, content } of iconTags()) {
      expect({ template, tag, text: content?.trim() ?? '' }).toEqual({ template, tag, text: '' });
      expect({ template, tag, svgIcon: /svgIcon\]?="/.test(attributes) }).toEqual({
        template,
        tag,
        svgIcon: true,
      });
    }
  });

  it('has every icon used in templates and in the weather codes', () => {
    const registered = new Set<string>(ICON_NAMES);
    const used = [...templateIconNames(), ...weatherIconNames()];
    expect(used.filter((name) => !registered.has(name))).toEqual([]);
  });

  it('has no icon that nothing uses', () => {
    const used = new Set([...templateIconNames(), ...weatherIconNames(), ...dataIconNames()]);
    expect(ICON_NAMES.filter((name) => !used.has(name))).toEqual([]);
  });

  it('registers every icon as an SVG that takes the text color', async () => {
    TestBed.configureTestingModule({ providers: [provideIcons()] });
    const registry = TestBed.inject(MatIconRegistry);
    for (const name of ICON_NAMES) {
      const svg = await firstValueFrom(registry.getNamedSvgIcon(name));
      expect(svg.getAttribute('viewBox')).toBe('0 -960 960 960');
      expect(svg.querySelector('path')?.getAttribute('d')).toMatch(/^[MmZz0-9.,\s-]/);
      expect(svg.querySelector('[fill]')).toBeNull();
    }
  });
});
