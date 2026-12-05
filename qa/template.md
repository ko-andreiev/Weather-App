# TC-NNN: <short title>

<!-- Title: what we check + the key condition, up to ~8 words.
     E.g. "Search for a city in English", "Forecast offline after the first visit".
     NNN is a running three-digit number; the file is cases/TC-NNN.md. -->

**Requirement:** R<N> (<requirement name from CLAUDE.md>)

<!-- One main requirement. If the TC also clearly touches another one, add it as a second line:
     **Also:** R<N> (<name>).
     For R1 (public link) add the mark "stage 8": it is checked only after deploy. -->

## Idea

<!-- 1–2 sentences: what exactly we check and why, which risk or behavior this TC catches.
     Type: Positive / Negative / Edge.
     This field is NOT passed to the executor (stage 7). -->

## Preconditions

<!-- Only what Playwright can set up before the first step. Each item has a concrete value.
     Required lines (even when the value is the default):
       - Device: phone 375×812 (touch) / desktop 1280×800
       - Device time zone: IANA name, e.g. Europe/Kyiv
       - Network: on / off (offline) / requests to the weather service return 500 / requests to the city search return 500
       - Favorites: empty / contain «Львів», «Tokyo»
     Extra lines when needed:
       - Previous visit: none / yes, the forecast for «Київ» was viewed (city local time at that moment)
       - Saved browser data: empty / corrupted (any invalid content)
       - Device time: a fixed date and time, e.g. 2026-12-05 23:30 Europe/Kyiv
       - Geolocation permission: granted / denied; Device coordinates: lat, lon
     Do not write storage key names, selectors or API URLs: only what the user experiences. -->

- Device:
- Device time zone:
- Network:
- Favorites:

## Steps

<!-- Numbered user actions, one per line, in user terms:
     "find the city «Київ»", "choose the option in «Харківська область»", "add the city to favorites",
     "close the browser and open the app again", "turn off the internet", "retry".
     Do NOT write: "click the star button", "click #search", "type into the input".
     A network change in the middle of the scenario is a step, not a precondition.
     Steps must be clear to the executor without the Idea field and without the expected result.
     UI strings and city names stay in Ukrainian in «» quotes; search queries stay exactly as typed. -->

1. Open the home page.
2. ...

## Expected result

<!-- Concrete, checkable statements; each one can be judged yes/no from a screenshot or page text.
     If a result belongs to an intermediate step, give its number: "After step 3: ...".
     Good: "At least 2 options «Odessa» with different countries/regions are shown".
     Good: "Hourly labels start from the current hour in Tokyo (UTC+9), not in Kyiv".
     Bad: "Everything works correctly", "The weather is displayed normally".
     This field is NOT passed to the executor (stage 7). -->

- ...
