# Plan: Say "pilot rating" on the status page (issue #22)

Risk tier: Low. Wording edits in one config value, the README, and the operations doc. No check, schedule, workflow, secret, or alert changes.

Domain skills: Django, Celery, API, FastAPI, React, Expo, authentication, email, and Sentry skills: not applicable because this repository holds only Upptime YAML config, generated data, and Markdown docs. frontend-design and impeccable: not applicable because the page's design comes from the `@upptime/status-page` package and is not changed. humanizer: not applicable because the issue gives the wording.

## Acceptance criteria

1. `introTitle` in `.upptimerc.yml` is `**OPEN's pilot hasn't opened yet.** Ratings are pilot ratings: they are unofficial and can change.` No other config value changes.
2. The README says the same, without the bold.
3. `docs/operations.md` describes the new wording, and says that every version until official ratings open keeps it. It still points to openpickleball/.github#63 and openpickleball/backend#548.
4. None of the three files says "demonstration".
5. After merge: the live page shows the new wording once Setup CI, which the merge starts, has run.

Criterion 3 is not in the issue. It is folded in because the operations doc quotes the page's wording and tells maintainers to keep the old sentence.

## Files that change

- `.upptimerc.yml`, `introTitle` (keep the double quotes, because the text has apostrophes and a colon):

  `introTitle: "**OPEN's pilot hasn't opened yet.** Ratings are pilot ratings: they are unofficial and can change."`
- `README.md`, line 7: `OPEN's pilot hasn't opened yet. Ratings are pilot ratings: they are unofficial and can change.`
- `docs/operations.md`, "How it works", the bullet that starts "OPEN's pilot hasn't opened yet":
  - "It also says that every rating is a demonstration rating." becomes "It also says that ratings are pilot ratings: they are unofficial and can change."
  - The last sentence becomes: Until official ratings open, every version keeps "Ratings are pilot ratings: they are unofficial and can change".
- This plan.

Earlier plans in `docs/plans/` keep the old wording, because they record what was decided then. The README's status table is generated: do not edit it.

## Order of work

1. Confirm the gate is red on the unchanged tree (output below).
2. Make the edits.
3. Run the gate and the render check.

## Risks

- A YAML mistake breaks every check. The gate parses the file and compares every other value with `origin/main`.
- Merging publishes the page: Setup CI (`setup.yml`) runs on a push to `main` that changes `.upptimerc.yml`, then builds and deploys the site. If that run fails or is cancelled, the old wording stays up until the next daily Static Site CI run (`site.yml`), which also builds and deploys the page. To publish sooner, rerun Setup CI or run `gh workflow run site.yml -R openpickleball/status`.
- Upptime's bot commits to `main` often, and edits the README's generated table. The edit to line 7 is outside that table, so a rebase should be clean.
- Chosen not to do: removing the first sentence. It stays until the pilot opens.

## Proof

This repository has no test suite, so the gate is derived:

- G1, criteria 1 to 4: `uv run -q --no-project --with pyyaml python <scratch>/check_wording.py <worktree>`.
- G2, scope: `git status --porcelain` lists only the four files above.
- Render check, criterion 1: pass the `introTitle` read from `.upptimerc.yml` through `snarkdown` 2, the page's Markdown renderer.
- Criterion 5 is checked after merge with `curl -sS https://status.openpb.org/`.

Measured on origin/main (aa9c75a), 2026-12-29: G1 exits 1 with 7 failures, including "still says demonstration" for each of the three files. The live page shows `<strong>OPEN's pilot hasn't opened yet.</strong> Every rating is a demonstration rating.`
