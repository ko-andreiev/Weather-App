import { zonedNow } from './time';

/**
 * Route data key: the page is drawn on the sky (`data: { [PAGE_HAS_SKY]: true }`). Such a page
 * puts `class="sky-page"` and `[attr.data-sky]` with its `SkyPhase` on its host.
 */
export const PAGE_HAS_SKY = 'hasSky';

/** The look of the sky, by the time of day. */
export type SkyPhase = 'dawn' | 'day' | 'dusk' | 'night';

/** 05–08 dawn, 09–16 day, 17–20 dusk, 21–04 night. */
export function skyPhase(hour: number): SkyPhase {
  if (hour >= 5 && hour < 9) {
    return 'dawn';
  }
  if (hour >= 9 && hour < 17) {
    return 'day';
  }
  if (hour >= 17 && hour < 21) {
    return 'dusk';
  }
  return 'night';
}

/** Ukrainian greeting for the hour: «Доброго ранку», «Добрий день», «Добрий вечір», «Доброї ночі». */
export function greeting(hour: number): string {
  if (hour >= 5 && hour < 12) {
    return 'Доброго ранку';
  }
  if (hour >= 12 && hour < 18) {
    return 'Добрий день';
  }
  if (hour >= 18 && hour < 23) {
    return 'Добрий вечір';
  }
  return 'Доброї ночі';
}

/**
 * The hour on the user's device (0–23). The home page greeting and sky speak to the user, so
 * they follow the device's clock; a city page's sky follows the city's own time zone.
 */
export function deviceHour(now: number = Date.now()): number {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return zonedNow(timeZone, now).hour;
}
