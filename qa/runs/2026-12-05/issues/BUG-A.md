**TC:** TC-016 (R6 favorites persist; R9 offline)

**Environment:** http://localhost:8090, Chromium headless 1280×800, Europe/Kyiv, persistent profile.

**Steps**
1. With network on: find «Львів», view the weather, add it to favorites. Close the browser.
2. Replace the values of all the app's localStorage records (`weather.favorites`, `weather.savedForecasts`) with the text `{not json`.
3. Launch the browser with the same profile while offline and open the app.

**Expected**
- The app opens (no blank page, no garbage text).
- A clear message says there is no internet connection or no saved data, with a way to retry.

**Actual**
- The app opens without errors and the favorites list is silently reset to «Поки що немає обраних міст».
- No message at all: nothing tells the user that the app is offline or that the saved favorites/forecast could not be read.
- After going online the app recovers correctly (new favorites are saved), so only the missing message is the problem.

**Evidence:** `runs/2026-12-05/evidence/TC-016/step-1.png`, `step-2.png`; observations `runs/2026-12-05/output/TC-016.md`.
