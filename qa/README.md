# QA: test cases

Black-box test cases for the app, written from `docs/TASK.md` only. The QA session that wrote them works in a separate folder outside this repository with no access to the source code or git history, so the cases describe what a user does and sees, not how the app is built. Test cases are in Ukrainian (see `CLAUDE.md`).

- `template.md` — the test case template approved by the owner: ID, requirement, idea, preconditions, steps, expected result.
- `cases/TC-NNN.md` — 28 test cases approved by the owner (the first draft had 51; merges and exclusions are listed in `matrix.md`).
- `matrix.md` — requirement (R1–R9) → test cases.
- `qa-session.CLAUDE.md`, `qa-session.settings.json` — the instructions and permission rules of the isolated QA session, kept here for transparency.

## How the cases are run (stage 7)

The QA lead session keeps the full cases. For each case, an executor subagent receives only the ID, preconditions and steps (no idea, no expected result), performs them with Playwright against a local production build and reports what it observed, with screenshots. The QA lead compares the observations with the expected results and marks each case Pass, Fail or Blocked. Every Fail becomes a GitHub issue labeled `bug`, fixed in its own `fix:` commit, and the case is run again. Run reports go to `qa/runs/`.
