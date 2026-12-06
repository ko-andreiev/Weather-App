# Coverage matrix: requirement → test cases

Version 2: the pool was cut from 51 to 28 TCs (merges and removals approved by the owner on 2026-12-05).
Version 3: R10 added (city suggestion by geolocation), TC-029 … TC-037, approved by the owner on 2026-12-05.
Version 4: TCs added from the owner's manual check on an iPhone (icons, search, region spelling), TC-038 … TC-043, approved by the owner on 2026-12-05.
Version 5: the template, the matrix and all TCs translated into English (owner's decision, 2026-12-05). UI strings and city and region names stay in Ukrainian in «» quotes.
Version 6: in TC-025, TC-026 and TC-027 the «дані на HH:MM» time is the time of the weather data: not later than the moment of viewing and not more than 15 min earlier (owner's decision, 2026-12-06). It replaces the ±2 min tolerance.
Version 7: TC-018 got step 6 (search for «Київ»), which its expected result already checked; in TC-025 step 7 reads "Retry, if a retry control is shown", because the app may recover by itself when the network returns (owner's approval, 2026-12-06).

There is no public link yet: tests run against the app on a local machine. TC-001 (R1) cannot run until a public link exists (stage 8).

Main: TCs that have the requirement in the **Requirement** field. Extra: in the **Also** field.
Type: P (positive), N (negative), E (edge).

| Requirement                                                                                             | Main TCs                                       | Extra TCs                              | Total | Negative/edge                                          |
| ------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | -------------------------------------- | ----- | ------------------------------------------------------ |
| R1 public link (**stage 8**)                                                                            | TC-001                                         | —                                      | 1     | none (positive only)                                   |
| R2 search in Ukrainian and English                                                                      | TC-002, TC-003, TC-004, TC-005, TC-041, TC-042 | TC-018, TC-043                         | 8     | TC-003, TC-004, TC-005, TC-018, TC-041, TC-042, TC-043 |
| R3 several matches, user chooses                                                                        | TC-006, TC-007, TC-043                         | TC-015, TC-023, TC-042                 | 6     | TC-006, TC-007, TC-015, TC-042, TC-043                 |
| R4 current weather and 7-day forecast                                                                   | TC-008, TC-009                                 | TC-023                                 | 3     | TC-009                                                 |
| R5 city local time                                                                                      | TC-010, TC-011, TC-012                         | TC-006, TC-025, TC-026, TC-032         | 7     | TC-010, TC-011, TC-012                                 |
| R6 favorites persist between visits                                                                     | TC-013, TC-014, TC-015, TC-016                 | TC-024, TC-027                         | 6     | TC-014, TC-015, TC-016                                 |
| R7 clear message and retry                                                                              | TC-017 … TC-022                                | TC-005, TC-025, TC-026, TC-028, TC-035 | 11    | all main                                               |
| R8 usable on a phone                                                                                    | TC-023, TC-024, TC-038, TC-039, TC-040         | TC-037                                 | 6     | TC-024, TC-037, TC-038, TC-039, TC-040                 |
| R9 saved forecast offline, «дані на HH:MM»                                                              | TC-025 … TC-028                                | TC-016, TC-040                         | 6     | TC-016, TC-028, TC-040                                 |
| R10 city suggestion by geolocation: suggests the user's city (name, region, country), wording not fixed | TC-029 … TC-037                                | —                                      | 9     | TC-030 … TC-037                                        |

**Coverage:** each of R1–R10 has at least one TC as its main requirement. 43 TCs in total.

## Themes from the stage 6 brief and later findings

| Theme                                                                      | TCs                                    |
| -------------------------------------------------------------------------- | -------------------------------------- |
| Ukrainian and English names                                                | TC-002                                 |
| Several cities with the same name                                          | TC-006, TC-007, TC-015                 |
| Names with an apostrophe                                                   | TC-003                                 |
| Nonsense and invalid query                                                 | TC-005, TC-017, TC-018                 |
| Distant time zone (Tokyo / Honolulu / New York)                            | TC-010, TC-025, TC-026                 |
| Day boundary: city vs device                                               | TC-012                                 |
| Favorites after closing the browser                                        | TC-013, TC-014, TC-015, TC-027         |
| Corrupted saved data                                                       | TC-016                                 |
| The weather service returns errors                                         | TC-019, TC-020, TC-021, TC-026         |
| No internet in an open tab                                                 | TC-022, TC-025, TC-028                 |
| No internet on reopening                                                   | TC-016, TC-027                         |
| Retry after recovery                                                       | TC-019, TC-020, TC-021, TC-022, TC-025 |
| 375px phone                                                                | TC-023, TC-024                         |
| The «дані на HH:MM» label                                                  | TC-025, TC-026, TC-027                 |
| Geolocation: permission granted (Kyiv, village, Tokyo)                     | TC-029, TC-030, TC-031, TC-032, TC-037 |
| Geolocation: denied, unavailable, service failure, no city                 | TC-033, TC-034, TC-035, TC-036         |
| Icons on a phone: slow network, third-party resources unavailable, offline | TC-038, TC-039, TC-040                 |
| Alternative English spellings (Kiev, Kharkov, Tokio)                       | TC-041                                 |
| Settlements only in results, the best match first                          | TC-042                                 |
| Spelling of region names                                                   | TC-043                                 |

## TC list

| ID     | Title                                                                       | Requirement  | Type | Was in v1   |
| ------ | --------------------------------------------------------------------------- | ------------ | ---- | ----------- |
| TC-001 | The app opens via the public link                                           | R1 (stage 8) | P    | 001         |
| TC-002 | Search for a city in Ukrainian and English                                  | R2           | P    | 003+004+005 |
| TC-003 | City name with an apostrophe (', ’, ʼ)                                      | R2           | E    | 006+007     |
| TC-004 | Letter case, extra spaces, multi-word and hyphenated names                  | R2           | E    | 009+011     |
| TC-005 | Empty query and a query of spaces only                                      | R2, R7       | N    | 010         |
| TC-006 | Same-name cities in different countries: the chosen one is shown            | R3, R5       | P/N  | 012+015     |
| TC-007 | Same-name places in one country                                             | R3           | E    | 013         |
| TC-008 | Current weather and the 7-day forecast                                      | R4           | P    | 016+017     |
| TC-009 | Changing the city updates both the current weather and the forecast         | R4           | N    | 018         |
| TC-010 | Local time of distant cities on a device in Kyiv                            | R5           | N    | 019+020+021 |
| TC-011 | Device in another time zone, city is Kyiv                                   | R5           | N    | 023         |
| TC-012 | Day boundary: tomorrow on the device, still today in the city               | R5           | E    | 024         |
| TC-013 | Favorites persist after a reload and after closing the browser              | R6           | P    | 026+027     |
| TC-014 | Removal from favorites persists, no duplicates                              | R6           | N    | 028+029     |
| TC-015 | Same-name cities in favorites are distinguishable                           | R6, R3       | E    | 030         |
| TC-016 | Corrupted saved data: offline and online                                    | R6, R9       | N    | 031+051     |
| TC-017 | City not found: a nonsense query                                            | R7           | N    | 032         |
| TC-018 | Special characters, HTML and emoji in the query                             | R7, R2       | N    | 033         |
| TC-019 | The weather service returns an error: retry after recovery                  | R7           | N    | 034         |
| TC-020 | The city search service returns an error: this is not "not found"           | R7           | N    | 035         |
| TC-021 | The weather service hangs or returns invalid data                           | R7           | N    | 036+037     |
| TC-022 | No internet in an open tab: retry after recovery                            | R7           | N    | 038         |
| TC-023 | Main scenario and the 7-day forecast on a 375px phone                       | R8, R3, R4   | P    | 039+040     |
| TC-024 | Favorites and a long city name on a phone                                   | R8, R6       | E    | 041+042     |
| TC-025 | No internet: saved forecast with «дані на HH:MM», fresh data after recovery | R9, R5, R7   | P    | 044+047+049 |
| TC-026 | Weather service failure: saved forecast, label time in Honolulu time        | R9, R5, R7   | P    | 045         |
| TC-027 | The app opens without internet after the first visit                        | R9, R6       | P    | 046         |
| TC-028 | No internet: a city that was never viewed                                   | R9, R7       | N    | 050         |
| TC-029 | City suggestion by geolocation: central Kyiv                                | R10          | P    | new         |
| TC-030 | Declining the suggestion: it does not return until the end of the visit     | R10          | N    | new         |
| TC-031 | Device in a village near a bigger city                                      | R10          | E    | new         |
| TC-032 | Device in Tokyo, device time zone is Kyiv                                   | R10, R5      | E    | new         |
| TC-033 | Geolocation permission denied                                               | R10          | N    | new         |
| TC-034 | Permission granted, but the location is unavailable                         | R10          | N    | new         |
| TC-035 | The service that turns coordinates into a city does not respond             | R10, R7      | N    | new         |
| TC-036 | Coordinates with no settlement (open sea)                                   | R10          | E    | new         |
| TC-037 | City suggestion on a 375px phone                                            | R10, R8      | E    | new         |
| TC-038 | Icons on a phone on a slow network, first visit                             | R8           | N    | new         |
| TC-039 | Icons on a phone when third-party resources do not load                     | R8           | N    | new         |
| TC-040 | Icons on a phone offline after the first visit                              | R8, R9       | N    | new         |
| TC-041 | Common alternative English spellings of names                               | R2           | N    | new         |
| TC-042 | Search results: settlements only, the best match first                      | R2, R3       | N    | new         |
| TC-043 | Region names follow Ukrainian spelling rules                                | R3, R2       | N    | new         |

Removed from v1: 002 (public link on a phone), 008 (St. John's), 014 (Springfield), 022 (Kathmandu), 025 (evening day boundary), 043 (error on a phone), 048 (label shows the last load).
