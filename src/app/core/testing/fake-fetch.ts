/** What a stubbed `fetch` does with one URL: answer it, or never answer (a hanging network). */
export type FakeFetchAnswer = Response | 'hang';

/**
 * Replaces the global `fetch` used by `provideHttpClient(withFetch())`. A hanging request
 * settles only when it is aborted, e.g. by the `timeout` option of `HttpClient`, exactly like a
 * real one. Undo with `vi.unstubAllGlobals()`.
 */
export function stubFetch(answer: (url: string) => FakeFetchAnswer): void {
  vi.stubGlobal(
    'fetch',
    vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = input instanceof Request ? input.url : String(input);
      const result = answer(url);
      if (result !== 'hang') {
        return Promise.resolve(result);
      }
      return new Promise<Response>((_, reject) => {
        const signal = init?.signal;
        signal?.addEventListener('abort', () => reject(signal.reason));
      });
    }),
  );
}

export function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}
