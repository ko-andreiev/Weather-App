# Stage 7, run 2: report (2026-12-06)

App: http://localhost:8090, the new build with fixes for #27–#30.
Execution: each TC went to an executor subagent that received only the ID, Preconditions and Steps (`input/`) and the rules in `EXECUTOR.md`. Each case started from a clean browser state. The QA lead judged the verdicts from `output/` and `evidence/`.
Browsers: Playwright 1.65.2. Chromium (headless) for desktop. WebKit (headless, 375×812, touch, DPR 3) for TC-038…040.

## Scope

1. Retest of the 4 failed TCs: TC-016, TC-027, TC-041, TC-042.
2. The 3 TCs that were blocked in run 1, now in WebKit: TC-038, TC-039, TC-040.
3. Regression in the same areas (my choice, 10 TCs):
   - offline and saved forecast: TC-022, TC-025, TC-026, TC-028;
   - favorites storage (touched by #28): TC-013;
   - search: TC-002, TC-003, TC-007, TC-017, TC-043.

## Summary

| Pass | Pass* | Fail | Blocked | Total |
|---|---|---|---|---|
| 17 | 0 | 0 | 0 | 17 |

Final verdicts after the owner's decision on the «дані на HH:MM» label (see below). Before the decision, TC-025 and TC-027 were Pass* (15 Pass, 2 Pass*).

Bugs: #27, #28, #29 and #30 are fixed. No new defects were found.

## Results

| TC | Group | Browser | Verdict | Facts |
|---|---|---|---|---|
| TC-016 | retest #28 | Chromium | Pass | Offline with `{not json` saved data: the interface opens with the offline banner and «Спробувати ще». Favorites show «Не вдалося прочитати збережені обрані міста. Додайте їх знову через пошук.» Online: search works and «Київ» survives a reload. No technical text. |
| TC-027 | retest #27 | Chromium | Pass | Offline relaunch: the interface opens with the offline banner and «Львів» in favorites. The «Львів» page shows «…Показано дані на 10:15.» with «Спробувати ще» and the same data. The visit was at 10:18:31: the label is 3.5 min earlier, within the updated rule (not later, at most 15 min earlier). |
| TC-041 | retest #29 | Chromium | Pass | «Kharkov» → «Харків», «Харківська область, Україна» first. «Kiev» → «Київ», «Місто Київ» first. «Tokio» → «Токіо», Японія first. |
| TC-042 | retest #30 | Chromium | Pass | First results: «Токіо», «Лондон», «Париж», «Київ» «Місто Київ». No districts, quarters or unrelated places. |
| TC-038 | was Blocked | WebKit | Pass | 5 s delay on every request: first content at about 15 s, already with icons. No Latin service words at 0, 3 and 10 s. «Очистити пошук» and «Прибрати з обраних: Львів…» have Ukrainian labels. |
| TC-039 | was Blocked | WebKit | Pass | Third-party hosts blocked: the app requested none. Icons in the header, search, star and «×». No Latin service words. |
| TC-040 | was Blocked | WebKit | Pass | Offline relaunch after a visit: the same icons as online (header, search, «×», offline icon, star, weather icons). «Показано дані на 10:15». |
| TC-002 | regression | Chromium | Pass | «Київ» and «Kyiv» lead to the same capital page. «Lviv» → «Львів». «Токіо» and «Tokyo» → «Токіо, Японія» with the same 13° and forecast. |
| TC-003 | regression | Chromium | Pass | All three apostrophes (', ’, ʼ) find «Кам’янець-Подільський», «Хмельницька область». The weather is shown. |
| TC-007 | regression | Chromium | Pass | «Київ» has 6 options, and the two Ukrainian «Київ» differ by region. The chosen option shows «Київ», «Миколаївська область, Україна». |
| TC-013 | regression | Chromium | Pass | Favorites «Львів» and «Нью-Йорк» stay after a reload and after a relaunch, with no duplicates. New York shows «Станом на 03:15» at 10:18 Kyiv time (−7 h). |
| TC-017 | regression | Chromium | Pass | Both nonsense queries show «За запитом «…» нічого не знайдено. Перевірте назву або спробуйте англійською.» After that, «Київ» is found. |
| TC-022 | regression | Chromium | Pass | Offline: the banner and the search message say «Немає з'єднання з інтернетом…», with «Спробувати ще». Online, after a retry: «Київ» is found and the query is kept. |
| TC-025 | regression | Chromium | Pass | Offline: «Показано дані на 17:15» with the same 13° and forecast. The device time +7 h was 17:19: the label is 4 min earlier, within the updated rule. Back online, the app removed the offline message by itself, so step 7 had no retry button and did not need one. |
| TC-026 | regression | Chromium | Pass | Weather service returning 500: «Не вдалося оновити: сервіс погоди не відповідає. Показано дані на 22:15.» with the same 23°. The device time −12 h was 22:17: the label is 2 min earlier, within the updated rule. |
| TC-028 | regression | Chromium | Pass | Offline search for «Tokyo»: «Немає з'єднання з інтернетом. Перевірте мережу і спробуйте ще.» with «Спробувати ще». No Kyiv data is shown as Tokyo. |
| TC-043 | regression | Chromium | Pass | «Місто Київ» appears only at the start of a line. «Миколаївська область» and «Львівська область» are lowercase and spelled the same in the options, on the city page and in favorites. |

## Owner decision: the «дані на HH:MM» label

The label, like «Станом на HH:MM», shows the time of the weather data. The service publishes data in 15-minute steps (10:15, 17:15, 22:15). The time is in the city's local time.

Owner's decision (2026-12-06, relayed by the stage session): "Час даних, правити ТК". The app stays as is. The TCs change.

New rule in TC-025, TC-026 and TC-027: HH:MM is not later than the moment of viewing and not more than 15 min earlier, in the city's local time. The ±2 min tolerance is gone.

Re-judged from the existing observations, with no re-run:

| TC | Label | Moment of viewing | Gap | Verdict |
|---|---|---|---|---|
| TC-025 | 17:15 | 17:19 (Tokyo) | 4 min | Pass* → Pass |
| TC-026 | 22:15 | 22:17 (Honolulu) | 2 min | Pass |
| TC-027 | 10:15 | 10:18 (Kyiv) | 3.5 min | Pass* → Pass |

Run 1 under the same rule: TC-025 (05:45 vs 05:49) and TC-026 (10:45 vs 10:48) become Pass. See the note in `runs/2026-12-05/report.md`.

## Notes on execution

- TC-038: the app's service worker answers repeated requests without the network, so the 5 s delay did not apply to them. The executor made two runs. Run A had the service worker allowed. Run B had it blocked, so every request got the delay. Both runs show the same icons and texts. The verdict uses both.
- TC-040: WebKit did not start with the profile at the Cyrillic path. The executor used an ASCII symlink to the same profile folder. This is a limitation of the test environment, not of the app.
- TC-025, step 7: the app recovers on its own when the network returns. The step now reads "Retry, if a retry control is shown" (owner's approval, 2026-12-06).
- TC-018 (from run 1): step 6 «Київ» was added to match its expected result (owner's approval, 2026-12-06).

## Extra observations (no issues filed)

- With a 5 s delay per request, the page stays empty for about 15 s before the first content (WebKit, run B). There is no loading indicator in that time.
- «Kharkov» results: «Kharkove» has the region «Чернігівська, Україна», without «область». Other regions show «… область».
- «Tokyo» results: «Tokyo» in Nepal has the region «Karnali Province» in English.
- The run 1 observations stand: the bare «°» unit, and some actions not marked as buttons for screen readers.

## Issues

| Issue | TC | State before the run | Action |
|---|---|---|---|
| #27 | TC-027, TC-040 | closed | retest passed, comment posted (`issues/comment-27.md`) |
| #28 | TC-016 | closed | retest passed, comment posted (`issues/comment-28.md`) |
| #29 | TC-041 | closed | retest passed, comment posted (`issues/comment-29.md`) |
| #30 | TC-042 | closed | retest passed, comment posted (`issues/comment-30.md`) |

Files: `input/`, `output/`, `evidence/`, `scripts/` and `verdicts.md` (the lead's working log) are in this folder.
