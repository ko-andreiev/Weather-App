/**
 * How long to wait for Open-Meteo. It sometimes hangs without answering, and a weak network
 * (mobile, captive Wi-Fi) can hold a request for minutes instead of failing. After this the
 * request fails with status 0, like a network error, so the city page shows the saved forecast
 * or an error instead of loading forever.
 */
export const API_TIMEOUT_MS = 10_000;
