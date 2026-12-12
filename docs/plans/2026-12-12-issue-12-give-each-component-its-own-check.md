# Plan: Give each component its own check and publish incident notes (issue #12)

Risk tier: Medium. A config and docs change, but it removes a public component, renames another, and changes launch wording. The real effect (Setup CI rebuilding the page) is visible only after merge. It changes no schedule, workflow, secret, or alert code, so the force-High triggers do not apply.

Domain skills: django, django-allauth, django-celery, django-ninja-api, python-fastapi, React, Expo, Brevo email: not applicable because this repository holds only Upptime YAML config, generated data, and Markdown docs. frontend-design and impeccable: not applicable because the page's design comes from the `@upptime/status-page` package and is not changed.

## User's decisions (2026-12-12)

1. Merge Results API and Ratings API into one component named "API". Keep the slug `results-api` so its uptime history continues. No anonymous ratings read or submission probe exists to split them.
2. Keep `/api/v1/health/ready` as its check, because it catches database and cache outages. Its public body names the database and cache, so the issue's second criterion stays open behind a backend follow-up. The PR says "Part of #12" and does not close it.
3. The pilot is open (backend#68). Drop "not yet launched" and say that ratings are demonstration ratings.

## Acceptance criteria

1. No two components share one check URL. The components are, in order: `results-api`, `rating-updates`, `web-app`, `partner-docs`, `developer-site`.
2. The first component is named "API", keeps slug `results-api`, URL `https://api.openpb.org/api/v1/health/ready`, and `expectedStatusCodes: [200]`.
3. No hand-written text (the config, `docs/operations.md`, and the README outside its generated table) still names a Results API or Ratings API component. The slug `results-api` stays, and the docs say it is the API component's slug.
4. The site name is "OPEN status". The config, README, and operations doc no longer say "not yet launched" or "not open to players yet", and each says ratings are demonstration ratings.
5. The page's intro links to the partner docs and the developer site. It does not link to the network stats, because `/api/v1/status/network` answers 404 until backend#580 ships.
6. `docs/operations.md` has an incident note template with What happened, Impact, and Fix, says every incident gets one, including those Upptime opens and closes itself, and says to post planned maintenance ahead of time.
7. The removed component's generated files (`history/ratings-api.yml`, `api/ratings-api/`, `graphs/ratings-api/`) are deleted. `results-api` files are untouched.

Not met by this change, and stated in the PR: "Every monitor URL is public and returns no internal detail" (the readiness body), and components for background workers, email, and webhooks (no public signal exists).

## Files that change

- `.upptimerc.yml`
  - Replace the two API entries and their comment with one entry: name `API`, slug `results-api`, same URL, codes, and icon. Comment: it reads the backend readiness check (200 when the API can serve requests, 503 when it cannot); the slug stays `results-api` to keep the history from when it was named that. Write the comment without the phrase "Results API".
  - `status-website.name`: `OPEN status`.
  - `introTitle`: `"**OPEN is in a pilot.** Every rating is a demonstration rating."`
  - `introMessage`: what the page is, that incidents and planned maintenance are posted in the status repository (keep that link), and links written exactly as `[partner docs](https://partner.openpb.org)` and `[developer site](https://dev.openpb.org)`.
  - The navbar stays as it is: it does not wrap, so more items would scroll off a phone screen.
- `docs/operations.md`
  - "How it works": replace the "Until OPEN opens to players" bullet with the pilot wording, and say the wording changes when official ratings open (backend#548). Add that each component has its own check, so two components never share a URL.
  - "Post an incident": component label list without `ratings-api`, noting that `results-api` is the API component. Step 5 points to the template. Add `### Incident note template` after the steps.
  - "Post a maintenance notice": example title "Planned maintenance: API", `expectedDown: results-api`, and post it at least a day ahead when the work is planned.
- `README.md`: the "OPEN is not yet launched" paragraph only. The table is generated and corrects itself on the next summary run.
- Delete `history/ratings-api.yml`, `api/ratings-api/`, `graphs/ratings-api/`.
- This plan.

The template is a fenced Markdown block to paste as the last comment, since the page shows a title and comments but not the issue body:

```
**What happened:** <one or two plain sentences, with start and end times in UTC>

**Impact:** <who was affected and what they could not do>

**Fix:** <what ended it, and what will stop it happening again>
```

Around it, in plain words: keep the blank lines between the three parts, because the status page joins lines without them; post it within two working days of the incident ending; Upptime opens and closes incidents on its own, so add the note to the closed issue (maintainers can comment on a locked issue); a false alarm still gets a short note saying so; keep hostnames, versions, error messages, and player data out; for a security incident the disclosure decision comes first. Do not add it as a GitHub issue template, since the doc already forbids templates that apply the label.

## Order of work

1. Confirm the gate is red on the unchanged tree (output below).
2. Edit the config, then the docs and README, then delete the stale files.
3. Run the gate, then the live drive.

## Risks

- Deleting the wrong history would lose the uptime record. Only `ratings-api` paths go; criterion 7 checks `results-api` stays. Git keeps the deleted files.
- A YAML mistake breaks every check. The gate parses the file.
- The bot commits to `main` every few minutes. A rebase could conflict only in generated `ratings-api` files: resolve it by keeping them deleted.
- `https://status.openpb.org/history/ratings-api` stops being listed. No sibling repository links to it (checked partner-docs, OPEN-developers, OPEN, OPEN-frontend).
- Chosen not to do: a 401 from a signed-in endpoint as a fake ratings check (it proves routing, not ratings), changing workflows, writing notes for past incidents, or editing backend ADR 0112. The last needs its own backend change.

## Proof

This repository has no test suite and no checks on pull requests. The gate is derived:

- G1, criteria 1 to 7: `uv run -q --no-project --with pyyaml python <scratch>/gate/check_status.py <worktree>`.
- G2, scope: `git status --porcelain` lists only the files named above.
- G3, the template renders as three separate lines on the page: `node <scratch>/gate/check_template.cjs <worktree>`. It renders the template from `docs/operations.md` with the page's own `snarkdown`.

G3 was added after review and run red before the fix, when the template had no blank lines. `node <scratch>/gate/check_template.cjs "$PWD"` exited 1 with:

```
rendered: <strong>What happened:</strong> Plain text.
<strong>Impact:</strong> Plain text.
<strong>Fix:</strong> Plain text.
no line break between What happened and Impact
no line break between Impact and Fix
```

Live drive (Medium, the changed path):

- `curl` each monitor URL: the API check answers 200, and every other component answers 2xx.
- Build the page the way `site.ts` in upptime/uptime-monitor does, with the new config, in a scratch directory and never in the worktree. Show the rendered intro, title, and both links. If the package will not build locally, render `introTitle` and `introMessage` with the `snarkdown` package the page uses and say so.

After merge, reported on the issue and not claimed in the PR: Setup CI completes, `history/summary.json` lists five components with "API" first, and the page shows the new intro.

Measured on origin/main (f4c7fd6), for each phrase-absent test: G1 exits 1 and reports 21 failures, including "C1 two components share one URL", "C3 old component name still in config" and "in operations", "C4 launch label still in config", "in operations" and "in readme", and "C7 stale history/ratings-api.yml". So each phrase is present today and the checks can fail. `curl https://api.openpb.org/api/v1/status/network` gives 404.
