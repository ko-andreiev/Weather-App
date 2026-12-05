import { HttpErrorResponse } from '@angular/common/http';
import { loadErrorKind } from './load-error';

describe('loadErrorKind', () => {
  it('treats a request that reached no server (status 0) as offline', () => {
    expect(loadErrorKind(new HttpErrorResponse({ status: 0 }), true)).toBe('offline');
  });

  it('treats any error as offline when the browser is offline', () => {
    expect(loadErrorKind(new HttpErrorResponse({ status: 503 }), false)).toBe('offline');
  });

  it.each([400, 429, 500, 503])('treats HTTP %i as an unavailable service', (status) => {
    expect(loadErrorKind(new HttpErrorResponse({ status }), true)).toBe('unavailable');
  });

  it('treats an unreadable response as an unavailable service', () => {
    expect(loadErrorKind(new TypeError('Unexpected response'), true)).toBe('unavailable');
  });
});
