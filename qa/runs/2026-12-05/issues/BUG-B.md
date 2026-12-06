**TC:** TC-027 (R9: saved forecast offline, «дані на HH:MM»)

**Environment:** http://localhost:8090 (production build of main), Chromium headless 1280×800, time zone Europe/Kyiv, persistent browser profile.

**Steps**
1. With network on: find «Львів», open its weather, add it to favorites (device time 22:48). Close the browser.
2. Launch the browser with the same profile while offline, open the app.
3. Open «Львів» from favorites.

**Expected**
- After step 3: the saved forecast for «Львів» is shown with the label «дані на HH:MM» (≈ 22:45–22:48, Kyiv time).
- It is clear that there is no internet and the data is not fresh; there is a way to retry.

**Actual**
- The app opens offline and lists «Львів» in favorites (good).
- After step 3 the saved forecast is shown as if it were fresh: only «Станом на 22:45 місцевого часу», no «дані на HH:MM» label, no offline message, no «Спробувати ще».
- By contrast, when the network drops in an already open tab (TC-025) the banner «Не вдалося оновити: немає з'єднання з інтернетом. Показано дані на 05:45.» does appear.

**Evidence:** `runs/2026-12-05/evidence/TC-027/step-2.png` (QA workspace), observations `runs/2026-12-05/output/TC-027.md`.
