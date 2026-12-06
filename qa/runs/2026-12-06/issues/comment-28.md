Retest on the new build (run 2, 2026-12-06): **passed**.

TC-016, Chromium 1280×800, persistent profile. After an online visit with «Львів» in favorites, both saved records in localStorage were replaced with `{not json`. Relaunched offline:
- The interface opens with the offline banner and «Спробувати ще».
- Favorites show «Не вдалося прочитати збережені обрані міста. Додайте їх знову через пошук.»
- Online after reload: search works and there are no garbage entries. «Київ» added to favorites survives a reload. No technical text (`undefined`, `SyntaxError`, `{not json`) at any step.
