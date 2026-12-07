import { HttpResourceRequest, httpResource } from '@angular/common/http';
import { Signal, computed, inject, linkedSignal } from '@angular/core';
import { API_TIMEOUT_MS } from './api-timeout';
import { City } from './city.model';
import { Connectivity } from './connectivity';
import { FORECAST_API_URL } from './forecast-client';
import { Coordinates, CurrentWeather } from './forecast.model';
import { SavedForecasts } from './saved-forecasts';

/** The weather right now in one city, for the home page (favorites and the suggestion). */
export interface Conditions {
  readonly temperature: number;
  readonly apparentTemperature: number;
  /** WMO weather interpretation code. */
  readonly weatherCode: number;
  readonly isDay: boolean;
  /**
   * Set when this is the saved copy shown because the live request failed or the device is
   * offline: the city-local time of that reading, e.g. "2026-12-05T14:30" («дані на 14:30»).
   */
  readonly savedTime?: string;
}

const CURRENT_FIELDS = ['temperature_2m', 'apparent_temperature', 'weather_code', 'is_day'];

/** One request for the current weather in all `places`, in their order. */
export function conditionsRequest(places: readonly Coordinates[]): HttpResourceRequest {
  return {
    url: FORECAST_API_URL,
    timeout: API_TIMEOUT_MS,
    params: {
      latitude: places.map((place) => place.latitude).join(','),
      longitude: places.map((place) => place.longitude).join(','),
      timezone: 'auto',
      current: CURRENT_FIELDS.join(','),
    },
  };
}

interface ConditionsApiItem {
  current: {
    temperature_2m: number;
    apparent_temperature: number;
    weather_code: number;
    is_day: number;
  };
}

/**
 * Open-Meteo answers one object for one place and an array for several. Returns the conditions
 * in request order. Throws if any item lacks the requested fields.
 */
export function parseConditions(raw: unknown): Conditions[] {
  const items: unknown[] = Array.isArray(raw) ? raw : [raw];
  return items.map((item) => {
    if (!isConditionsItem(item)) {
      throw new TypeError('Unexpected Open-Meteo current weather response');
    }
    const { current } = item;
    return {
      temperature: current.temperature_2m,
      apparentTemperature: current.apparent_temperature,
      weatherCode: current.weather_code,
      isDay: current.is_day === 1,
    };
  });
}

/**
 * The current weather for each of `cities`, by city id. Call in an injection context.
 *
 * One request covers all cities and is sent again only when the set of cities changes or the
 * device comes back online. While a new request loads, the last live values stay. When the
 * request fails or the device is offline, a city falls back to the current weather of its saved
 * forecast, marked with `savedTime`; a city with neither is missing from the map.
 */
export function cityConditions(
  cities: () => readonly City[],
): Signal<ReadonlyMap<number, Conditions>> {
  const connectivity = inject(Connectivity);
  const saved = inject(SavedForecasts);
  const list = computed(cities, { equal: sameIds });

  const live = httpResource(
    () => {
      const places = list();
      return places.length && connectivity.online() ? conditionsRequest(places) : undefined;
    },
    { parse: parseConditions },
  );

  const latest = linkedSignal<
    { places: readonly City[]; values: Conditions[] | undefined },
    ReadonlyMap<number, Conditions>
  >({
    source: () => ({ places: list(), values: live.hasValue() ? live.value() : undefined }),
    computation: ({ places, values }, previous) => {
      if (!values || values.length !== places.length) {
        return previous?.value ?? new Map();
      }
      return new Map(places.map((city, i) => [city.id, values[i]]));
    },
  });

  return computed(() => {
    const fresh = latest();
    const failed = live.status() === 'error' || !connectivity.online();
    const result = new Map<number, Conditions>();
    for (const city of list()) {
      const conditions = fresh.get(city.id) ?? (failed ? savedConditions(city.id) : undefined);
      if (conditions) {
        result.set(city.id, conditions);
      }
    }
    return result;

    function savedConditions(id: number): Conditions | undefined {
      const copy = saved.get(id);
      return copy && fromSaved(copy.forecast.current);
    }
  });
}

function fromSaved(current: CurrentWeather): Conditions {
  return {
    temperature: current.temperature,
    apparentTemperature: current.apparentTemperature,
    weatherCode: current.weatherCode,
    isDay: current.isDay,
    savedTime: current.time,
  };
}

function sameIds(a: readonly City[], b: readonly City[]): boolean {
  return a.length === b.length && a.every((city, i) => city.id === b[i].id);
}

function isConditionsItem(raw: unknown): raw is ConditionsApiItem {
  if (typeof raw !== 'object' || raw === null) {
    return false;
  }
  const current = (raw as Partial<ConditionsApiItem>).current;
  return (
    typeof current === 'object' &&
    current !== null &&
    typeof current.temperature_2m === 'number' &&
    typeof current.apparent_temperature === 'number' &&
    typeof current.weather_code === 'number' &&
    typeof current.is_day === 'number'
  );
}
