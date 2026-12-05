/**
 * How long to wait for Open-Meteo. It sometimes hangs without answering, and a weak network
 * (mobile, captive Wi-Fi) can hold a request for minutes instead of failing. After this the
 * request fails with status 0, like a network error, so the page shows the saved forecast or
 * an error instead of loading forever.
 *
 * Open-Meteo usually answers in well under a second, and a forecast is about 3 KB: even slow
 * 3G with a fresh TLS connection needs about 2 s. 6 s leaves room for that without making
 * people wait long on a dead connection (plus up to `PROBE_TIMEOUT_MS` to explain why).
 */
export const API_TIMEOUT_MS = 6_000;
