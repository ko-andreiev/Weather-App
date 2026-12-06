Retest on the new build (run 2, 2026-12-06): **passed**.

TC-027, Chromium 1280×800, Europe/Kyiv, persistent profile. Online visit: «Львів» viewed at 10:18 and added to favorites, browser closed. Relaunched offline:
- The home page opens with «Немає з'єднання з інтернетом», «Пошук і оновлення погоди запрацюють, щойно з'явиться зв'язок.» and «Спробувати ще». «Львів» is in favorites.
- The «Львів» page shows «Не вдалося оновити: немає з'єднання з інтернетом. Показано дані на 10:15.» with «Спробувати ще», and the same current weather and 7-day forecast as on the online visit.

The same behaviour was seen in WebKit on a 375px phone (TC-040).

Note, not a blocker: the label shows the time of the data (10:15, in 15-minute steps), not the time of the visit (10:18). This is an open question for the owner, not part of this bug.
