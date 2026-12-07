import { HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { of } from 'rxjs';
import { FORECAST_API_URL } from '../forecast-client';

/** Every stubbed city: 5 °C, feels like 3 °C, overcast, day. */
export const STUB_CURRENT = {
  current: { temperature_2m: 5, apparent_temperature: 3, weather_code: 3, is_day: 1 },
};

/**
 * Answers the home page's current weather requests (`cityConditions`) at once with
 * `STUB_CURRENT` for each place, so component tests need not flush them. Other requests,
 * including the city page forecast, go on to the next handler.
 */
export const currentWeatherStub: HttpInterceptorFn = (req, next) => {
  if (req.url !== FORECAST_API_URL || req.params.has('daily')) {
    return next(req);
  }
  const places = (req.params.get('latitude') ?? '').split(',').length;
  const body = places === 1 ? STUB_CURRENT : Array.from({ length: places }, () => STUB_CURRENT);
  return of(new HttpResponse({ status: 200, body }));
};
