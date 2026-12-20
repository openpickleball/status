# Plan: Stop saying the pilot is running until it opens (issue #18)

Risk tier: Low. Three wording edits in one config value, the README, and the operations doc. No check, schedule, workflow, secret, or alert changes.

Domain skills: django, django-allauth, django-celery, django-ninja-api, python-fastapi, React, Expo, and Brevo: not applicable because this repository holds only Upptime YAML config, generated data, and Markdown docs. frontend-design and impeccable: not applicable because the page's design comes from the `@upptime/status-page` package and is not changed. humanizer: not applicable because the wording is given below.

## Acceptance criteria

1. `introTitle` in `.upptimerc.yml` is `**OPEN's pilot hasn't opened yet.** Every rating is a demonstration rating.` No other config value changes.
2. The README says the same, without the bold.
3. `docs/operations.md` says that the pilot hasn't opened, points to openpickleball/.github#63 for the opening date, and says to change the wording when the pilot opens and again when official ratings open (openpickleball/backend#548). It says that every version until then keeps "Every rating is a demonstration rating".
4. None of the three files says that OPEN is in a pilot.
5. After merge: the live page shows the new wording once Static Site CI has run.

## Files that change

- `.upptimerc.yml`, `introTitle`: `"**OPEN's pilot hasn't opened yet.** Every rating is a demonstration rating."` (keep the double quotes, because the text has apostrophes).
- `README.md`, line 7: `OPEN's pilot hasn't opened yet. Every rating is a demonstration rating.`
- `docs/operations.md`, "How it works", last bullet, replaced with:

  > - OPEN's pilot hasn't opened yet, and the page says so. It also says that every rating is a demonstration rating. Change the wording in `status-website` in `.upptimerc.yml`, in the README, and here when the pilot opens, on the opening date posted on openpickleball/.github#63, and again when official ratings open (openpickleball/backend#548). Until official ratings open, every version keeps "Every rating is a demonstration rating".

- This plan.

Earlier plans in `docs/plans/` keep the old wording, because they record what was decided then. The README's status table is generated: do not edit it.

## Order of work

1. Confirm the gate is red on the unchanged tree (output below).
2. Make the three edits.
3. Run the gate and the render check.

## Risks

- A YAML mistake breaks every check. The gate parses the file and compares every other value with `origin/main`.
- Merging does not publish the page. `site.yml` runs on a push only when `assets/**` changes, otherwise daily at 01:43 UTC. After merge, run it by hand: `gh workflow run site.yml -R openpickleball/status`.
- The issue must stay open after merge, because it also tracks putting the pilot wording back on the opening date. The pull request says `Refs #18`, not `Closes #18`.
- Chosen not to do: automating the change of wording on the opening date, or editing backend ADR 0112 (a separate change, as the issue says).

## Proof

This repository has no test suite, so the gate is derived:

- G1, criteria 1 to 4: `uv run -q --no-project --with pyyaml python <scratch>/gate/check_pilot.py <worktree>`.
- G2, scope: `git status --porcelain` lists only the four files above.
- Render check: pass the `introTitle` read from `.upptimerc.yml` through `snarkdown` 2, which is what the page uses for it (`src/routes/index.svelte` in `@upptime/status-page` 1.17.0).
- Criterion 5 is checked after merge with `curl -sS https://status.openpb.org/`.

Measured on origin/main (e78d507), 2026-12-19: G1 exits 1 with 8 failures, including "says the pilot is running" for each of the three files. The live page shows `<strong>OPEN is in a pilot.</strong> Every rating is a demonstration rating.`
