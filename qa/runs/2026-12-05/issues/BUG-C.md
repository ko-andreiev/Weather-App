**TC:** TC-041 (R2: search in Ukrainian and English, common alternative spellings)

**Environment:** http://localhost:8090, Chromium headless 1280×800, Europe/Kyiv.

**Steps**
1. Open the home page.
2. Type «Kharkov» in the city search.

**Expected**
- The results include «Харків» (Харківська область, Україна), the same city as for «Kharkiv».

**Actual**
- «Знайдено: 4»: Kharko (Азербайджан), Kharkove (Чернігівська), Kharkove (Запорізька область), Khar’kovka (Росія). No «Харків».
- For comparison, «Kiev» and «Tokio» work: «Київ, Місто Київ» and «Токіо, Японія» are first.

**Evidence:** `runs/2026-12-05/evidence/TC-041/step-3.png`; observations `runs/2026-12-05/output/TC-041.md`.
