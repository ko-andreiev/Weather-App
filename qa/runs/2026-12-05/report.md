# Run report: 2026-12-05

**App:** http://localhost:8090 (production build of main, local machine). **Browser:** Chromium headless (Playwright 1.65.2). **Executor:** subagent per TC, given only ID, Preconditions and Steps (`input/`). Raw observations: `output/`, screenshots: `evidence/`, scripts: `scripts/`.

**Scope:** TC-002 … TC-043 (42 TCs). TC-001 (R1, public link) not run: stage 8, no public link yet.

## Summary

| Result | Count |
|---|---|
| Pass | 35 (TC-025 and TC-026 were Pass* until the owner's decision on 2026-12-06, now Pass) |
| Fail | 4 |
| Blocked | 3 |

Bugs filed: [#27](https://github.com/sadiloanastasia/Weather-App/issues/27) (TC-027), [#28](https://github.com/sadiloanastasia/Weather-App/issues/28) (TC-016), [#29](https://github.com/sadiloanastasia/Weather-App/issues/29) (TC-041), [#30](https://github.com/sadiloanastasia/Weather-App/issues/30) (TC-042).

## Results

| TC | Verdict | Actual (short) | Bug |
|---|---|---|---|
| TC-002 | Pass | «Київ» and «Kyiv» → same «Київ, Місто Київ, Україна» (id 703448), same data; «Lviv» → «Львів»; «Токіо» and «Tokyo» → same «Токіо, Японія», identical 7-day forecast. Note: «Tokyo» results also include unrelated «Tonggŏch’ado-ri» (South Korea). | |
| TC-003 | Pass | All three apostrophes (', ’, ʼ) find «Кам’янець-Подільський, Хмельницька область, Україна»; weather shown; apostrophe rendered as a character (’). | |
| TC-004 | Pass | «   кИЇв   », «  KYIV  » → «Київ» (місто Київ) first; «Біла Церква» found (Київська область); «Нью-Йорк» and «New York» → Нью-Йорк, США first. No "not found", no partial matches. | |
| TC-005 | Pass | Empty and spaces-only search: page unchanged, no request, no error. «Київ» then found (10 options). Note: results also include districts («Київський район», «Київський квартал»). | |
| TC-006 | Pass | «Odessa»: 10 options with region and country, «Одеса, Одеська область, Україна» and «Одеса, Техас, США» distinct; chosen UA → 22:45 (= Kyiv). «Paris»: France and Texas distinct; chosen «Париж, Техас, США» → «Станом на 14:45 місцевого часу» at 22:45 Kyiv (−8 h). | |
| TC-007 | Pass | «Київ»: options differ by region («Місто Київ, Україна» at line start, «Миколаївська область, Україна»). Chosen → title «Київ», subtitle «Миколаївська область, Україна», forecast for 47.86, 31.02. Note: URL became /?q=Київ (not /city/<id> as for other cities). | |
| TC-008 | Pass | Lviv: 0°, «Хмарно», 7 consecutive days 5–11 Dec from «Сьогодні», weekdays match, max ≥ min, no technical values. Note: unit shown as bare «°» (no C/F); one icon button has no text or aria-label. | |
| TC-009 | Pass | Kyiv −4°, forecast 5–11 Dec; after choosing «Токіо, Японія»: 9°, «Станом на 05:45», forecast 6–12 Dec. No Kyiv data left. | |
| TC-010 | Pass | At 22:45 Kyiv: Tokyo «Станом на 05:45» (+7 h), today 6 Dec; New York 15:45 (−7 h), today 5 Dec; Honolulu 10:45 (−12 h), today 5 Dec. Note: New York option has no state label («Нью-Йорк, США»). | |
| TC-011 | Pass | Device LA 12:46; Kyiv shown «Станом на 22:45 місцевого часу» (+10 h). Forecast «Сьогодні 5 грудня» = Kyiv date. | |
| TC-012 | Pass | Device Kiritimati Sun 6 Dec 10:46; Honolulu «Станом на 10:45», forecast «Сьогодні 5 грудня» … «Пʼятниця 11 грудня» (device date + 5), weekdays match. | |
| TC-013 | Pass | After reload and after a browser restart the favorites list has «Львів» and «Нью-Йорк, Нью-Йорк, США» once each; opening New York from favorites shows 15:45 at 22:47 Kyiv (−7 h). Steps 3–4 checked via the saved list (the list is not shown on the city page). | |
| TC-014 | Pass | «Lviv» opens the city already marked «Прибрати з обраних», no second add; after removing «Одеса» (toast with «Повернути») and a browser restart the favorites are «Львів», «Токіо» once each. | |
| TC-015 | Pass | Two favorites «Одеса / Одеська область, Україна» and «Одеса / Техас, США» after restart; Texas opens with 14:45 (−8 h), Ukraine with 22:45 (= Kyiv). | |
| TC-016 | Fail | Corrupted storage, offline launch: app shell opens, favorites silently reset to empty, but no message about no internet or missing saved data is shown (expected after step 1/2). Online afterwards: no garbage, «Київ» added and kept after reload. | #28 |
| TC-017 | Pass | Both nonsense queries: «За запитом «…» нічого не знайдено. Перевірте назву або спробуйте англійською.», no weather, no errors; new search «Київ» works right away. | |
| TC-018 | Pass | All 4 queries shown as plain text in «За запитом «…» нічого не знайдено…»; no alert, no injected img, no errors. Note: the last expected bullet (new search «Київ») is not in the TC steps, so it was not exercised; TC needs a step 6. | |
| TC-019 | Pass | Weather 500: «Сервіс погоди не відповідає. Спробуйте ще раз за хвилину.» + «Спробувати ще», differs from not found, no technical text; after recovery the retry shows Lviv weather without a new search. | |
| TC-020 | Pass | Search service 500 → «Сервіс погоди не відповідає. Спробуйте ще раз трохи згодом.» + «Спробувати ще», not "not found"; after recovery the retry shows 10 results for «Київ» without retyping. Note: the message names the weather service although the city search failed. | |
| TC-021 | Pass | Hang: «Завантажуємо погоду…», then by 10 s «Сервіс погоди не відповідає / Спробуйте ще раз за хвилину.» + «Спробувати ще». 200 `{}`: same message, no NaN/undefined. After recovery the retry shows Lviv weather. | |
| TC-022 | Pass | Offline search: «Немає з'єднання з інтернетом. Перевірте мережу і спробуйте ще.» + «Спробувати ще», differs from not found, no technical text on screen (504s only in console); after reconnect the retry shows 10 results for «Київ» without retyping. Note: executor did not find the retry control by role=button (text is in a span). | |
| TC-023 | Pass | 375px: no horizontal scroll on any step; «Odessa» list rows 341×64, full labels; Odesa page and all 7 days fully visible (evidence/TC-023/step-3.png); controls 40×40 or larger; main text 14–16px. Note: secondary labels («місцевого часу», «Вітер», dates) are 11–12px. | |
| TC-024 | Pass | 375px: 4 favorites incl. «Llanfairpwllgwyngyll / Уельс, Велика Британія» fully visible, no overlap (evidence/TC-024/step-4.png); remove buttons 40×40; no horizontal scroll; Tokyo opens from favorites; after removing «Львів» the list is Токіо, Харків, Llanfairpwllgwyngyll. | |
| TC-025 | Pass (was Pass*) | Offline after viewing Tokyo at 22:49 Kyiv: saved forecast (same values) with «Не вдалося оновити: немає з'єднання з інтернетом. Показано дані на 05:45.» + «Спробувати ще»; label in Tokyo time. Back online: the app refreshed by itself, banner gone (step 7 retry not needed). *Label shows data time 05:45, not load time 05:49 (same as TC-026). | |
| TC-026 | Pass (was Pass*) | Weather 500 after viewing Honolulu at 22:48 Kyiv: saved forecast (25°, same 7 days) with «Не вдалося оновити: сервіс погоди не відповідає. Показано дані на 10:45.» + «Спробувати ще», no «500» on screen. *Label is Honolulu time (−12 h) but shows the data timestamp 10:45, 3 min before load time 10:48 (tolerance in TC is ±2 min). Open question 1 resolved by observation: label = data time, 15-min granularity. | |
| TC-027 | Fail | Offline relaunch after a visit: app opens and lists «Львів», but opening it shows the saved forecast as if fresh: no «дані на HH:MM» label, no offline message, no retry («Станом на 22:45» only). | #27 |
| TC-028 | Pass | Offline search «Tokyo» after viewing Kyiv: «Немає з'єднання з інтернетом. Перевірте мережу і спробуйте ще.» + «Спробувати ще»; Kyiv data not shown as Tokyo. | |
| TC-029 | Pass | Central Kyiv: «Схоже, ви тут: Київ / Місто Київ, Україна» with «Показати погоду» / «Ні»; nothing opened or added for 10 s; «Показати погоду» opens «Київ, Місто Київ, Україна», 22:45 (= Kyiv). Note: «Показати погоду» is not exposed as a button role. | |
| TC-030 | Pass | Suggestion «Схоже, ви тут: Київ, Місто Київ, Україна» with «Показати погоду» / «Ні»; after «Ні» it disappeared, weather not opened; not shown again after search, adding «Львів» to favorites and returning home (2 ways). | |
| TC-031 | Pass | Sokilnyky coords: «Схоже, ви тут: Сокільники, Львівська область, Україна»; «Показати погоду» opens Сокільники, Львівська область, 22:45 (= Kyiv). | |
| TC-032 | Pass | Tokyo coords, Kyiv TZ: «Схоже, ви тут: Токіо / Токіо, Японія»; weather for Токіо with «Станом на 05:45» at 22:49 Kyiv (+7 h). | |
| TC-033 | Pass | Geolocation denied: no suggestion, no banner or error for 10 s; «Львів» from favorites and «Харків» via search both open normally. | |
| TC-034 | Pass | Position unavailable: no suggestion, no banner or error, no endless indicator; search finds and opens «Київ». | |
| TC-035 | Pass | Reverse-geocoding service 500: no suggestion, no banner, no technical text on screen (500 only in console); search opens «Львів». | |
| TC-036 | Pass | Atlantic coordinates: no suggestion, no message or dialog for 10 s; search opens «Київ, Місто Київ, Україна». | |
| TC-037 | Pass | 375px: suggestion «Схоже, ви тут: Сокільники, Львівська область, Україна» fully visible; «Показати погоду» 162×40 and «Ні» 64×40, no overlap; no horizontal scroll; «Ні» hides it without opening weather; search then finds «Київ». | |
| TC-038 | Blocked | Needs mobile Safari (WebKit); WebKit does not launch on this host: missing system libraries (libevent-2.1-7t64, libgstreamer-plugins-bad1.0-0, libavif16), installing them needs sudo. | |
| TC-039 | Blocked | Same as TC-038 (WebKit). | |
| TC-040 | Blocked | Same as TC-038 (WebKit). | |
| TC-041 | Fail | «Kiev» → «Київ, Місто Київ, Україна» first (OK); «Tokio» → «Токіо, Японія» first (OK); «Kharkov» → 4 results (Kharko, Kharkove ×2, Khar’kovka), no «Харків». | #29 |
| TC-042 | Fail | Best match first: OK for Tokyo, London, Paris, Kyiv. Settlements only: «Kyiv» results include districts and a quarter («Київський район» ×3, «Київський квартал»); «Tokyo» results include «Tonggŏch'ado-ri» (South Korea), unrelated to the query. | #30 |
| TC-043 | Pass | On screen region names are lowercase inside a line («Миколаївська область, Україна», «Львівська область, Україна»); «Місто Київ» only at the start of a line (evidence/TC-029/step-1.png); same spelling in search, city page and favorites. Note: saved data holds «Львівська Область», but the UI shows it correctly. | |

## Blocked

- **TC-038, TC-039, TC-040** need mobile Safari (WebKit). WebKit is installed but does not launch on this host: missing system libraries `libevent-2.1-7t64`, `libgstreamer-plugins-bad1.0-0`, `libavif16`. Installing them needs `sudo` (`sudo npx playwright install-deps webkit`), which the QA session does not run. After the owner installs them, these three TCs can run.

## Open questions settled on the running app

- **«дані на HH:MM» time (TC-025, TC-026, Pass\*):** the label shows the time of the data from the weather service (15-minute steps, e.g. 05:45), not the moment of loading (05:49). The time is in the city's local time, as required. The TCs expect ±2 min of the load time; if the owner accepts "data time" as correct, the tolerance in TC-025…TC-027 should change to "the «Станом на» time of the saved data".
- **Hang limit (TC-021):** the app gives up after about 10 s, within the 20 s in the TC.
- **Which request is which service:** city search = geocoding-api.open-meteo.com + photon.komoot.io; weather = api.open-meteo.com/v1/forecast; city by coordinates = api.bigdatacloud.net.

## TC defects found during the run (not app bugs)

- **TC-018:** the last expected bullet (a new search «Київ» works) has no matching step. Add step 6.

## Observations outside the expected results (not filed)

- Temperature unit is a bare «°» (no C/F) (TC-008).
- Some controls are not exposed as buttons: «Спробувати ще» (span), «Показати погоду» (link) (TC-022, TC-029); one icon button had no text found by the executor (TC-008).
- Secondary labels on a phone are 11–12px («місцевого часу», «Вітер», dates) (TC-023).
- The search-service failure message says «Сервіс погоди не відповідає» although the city search failed (TC-020).
- Saved data stores the region as «Львівська Область»; the UI shows «Львівська область» (TC-043).

## Update 2026-12-06: owner decision on «дані на HH:MM»

The owner decided that the label shows the time of the weather data: "Час даних, правити ТК". TC-025, TC-026 and TC-027 now say: HH:MM is not later than the moment of viewing and not more than 15 min earlier, in the city's local time. Under this rule, TC-025 (05:45 vs 05:49) and TC-026 (10:45 vs 10:48) pass. Final run 1 counts: 35 Pass, 4 Fail, 3 Blocked. The Fail and Blocked cases were re-run in run 2 (`runs/2026-12-06/report.md`).
