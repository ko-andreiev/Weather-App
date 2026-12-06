**TC:** TC-042 (R2/R3: search results contain settlements only, best match first)

**Environment:** http://localhost:8090, Chromium headless 1280×800, Europe/Kyiv.

**Steps**
1. Open the home page.
2. Search «Kyiv», then «Tokyo».

**Expected**
- Every result is a settlement (city, town, village); no districts, quarters, parks and so on.
- Results are related to the query.

**Actual**
- «Kyiv»: the best match is first (good), but the list also contains districts and a quarter: «Київський район» (Харківська, Донецька, Полтавська області) and «Київський квартал» (Київська область). The same happens for «Київ».
- «Tokyo»: the list contains «Tonggŏch'ado-ri» (Jeollanam-do, South Korea), which is unrelated to the query.
- Best-match-first is correct for Tokyo, London, Paris and Kyiv.

**Evidence:** `runs/2026-12-05/evidence/TC-042/step-5.png`, `step-2.png`; observations `runs/2026-12-05/output/TC-042.md`.
