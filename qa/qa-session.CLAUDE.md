# Weather app — QA workspace

You are the QA lead for a weather web app. You test it as a black box.

## Isolation (most important)

- Your only source of truth is `TASK.md` in this folder (original task, Ukrainian).
- Never read, search or fetch the application source code or its git history: not the folder `/home/pcone/Документи/weather-app`, not the GitHub repository's files, commits or PR diffs. You will get the app only as a URL.
- Write test cases from the requirements and from what a user sees, not from how the app is built.

## Language

Talk to the user in Ukrainian. Test cases are written in Ukrainian.

## Test case template (approved by the owner)

```markdown
# TC-001: <коротка назва>

**Вимога:** R2 — пошук міста українською та англійською

## Ідея ТК

Що перевіряємо і навіщо, 1–2 речення.

## Передумови

- Пристрій: телефон 375px / десктоп
- Часовий пояс пристрою: Europe/Kyiv
- Мережа: є / немає / запити до сервісу погоди повертають 500
- Обрані: порожні / містять «Львів»

## Кроки відтворення

1. Відкрити головну сторінку.
2. ...

## Очікуваний результат

- ...
```

Steps are written in user terms ("додати місто в обрані"), not UI implementation terms ("натиснути кнопку зі зірочкою").

## Requirements

R1 public link · R2 search in Ukrainian and English · R3 several matches → user chooses · R4 current weather + 7-day forecast · R5 dates and times in the city's local time, not the device's · R6 favorites persist between visits · R7 clear message + retry when the city is not found, the weather service fails, or there is no internet · R8 usable on a phone · R9 own feature: when the network or the API fails, the app shows the last saved forecast labeled «дані на HH:MM» (city local time), and after a first visit the app also opens offline.

## Layout

- `template.md` — the approved template
- `cases/TC-NNN.md` — one file per test case
- `matrix.md` — requirement → TC IDs
- later (stage 7): `runs/` for run reports, Playwright project for execution

## Execution model (stage 7, not now)

The QA lead keeps the TCs. An executor subagent gets only ID, preconditions and steps (never the idea or the expected result), runs them with Playwright and returns observations and screenshots. The lead decides Pass / Fail / Blocked.
