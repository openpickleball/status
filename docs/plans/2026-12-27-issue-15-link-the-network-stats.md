# Plan: Link the network stats from the status page (issue #15)

Risk tier: Low. One sentence added to one config value. No check, component, schedule, workflow, secret, or alert changes.

Domain skills: django, django-allauth, django-celery, django-ninja-api, python-fastapi, React, Expo, and Brevo: not applicable because this repository holds only Upptime YAML config, generated data, and Markdown docs. frontend-design and impeccable: not applicable because the page's design comes from the `@upptime/status-page` package and is not changed. humanizer: not applicable because the wording is given below.

## Decision

No page shows the numbers: the app has none, and the developer site's Network health page describes the stats without showing them. The maintainer decided on 2026-12-27 to link to the API response, labeled as raw data, and to link next to it to the developer site's explanation.

## Acceptance criteria

1. The linked URL, `https://api.openpb.org/api/v1/status/network`, answers 200 in production without signing in.
2. The status page's intro links to the network stats and says that they are raw data (JSON).
3. The intro also links to `https://dev.openpb.org/network-health/#network-stats`, which explains the numbers.
4. No other config value changes, the existing intro text stays, and no component is added.
5. After merge: the live page shows both links once Static Site CI has run.

## Files that change

- `.upptimerc.yml`, `introMessage`: add this at the end, after the developer site sentence, wrapped like the lines above it:

  > OPEN also publishes its [network stats](https://api.openpb.org/api/v1/status/network) as raw data (JSON). The developer site explains [what the numbers mean](https://dev.openpb.org/network-health/#network-stats).

- This plan.

`README.md` and `docs/operations.md` do not describe the intro's links, so they stay as they are.

## Order of work

1. Confirm the gate is red on the unchanged tree (output below).
2. Make the edit.
3. Run the gate and the render check.

## Risks

- A YAML mistake breaks every check. The gate parses the file and compares every other value with `origin/main`.
- Every count is hidden today (`null`, `below_threshold: true`), so the raw answer looks empty. That is why the explanation is linked too.
- The developer site still says the stats are "in no release yet". openpickleball/developers#37 tracks that. It is out of scope here.
- Merging does not publish the page. `site.yml` runs on a push only when `assets/**` changes, otherwise daily at 01:43 UTC. After merge, run it by hand: `gh workflow run site.yml -R openpickleball/status`.
- Chosen not to do: showing the counts on the page (the API sends no CORS header for this site), or adding a component for the stats.

## Proof

This repository has no test suite, so the gate is derived:

- G1, criteria 1 to 4: `uv run -q --no-project --with pyyaml python <scratch>/gate/check_network.py <worktree>`. It parses the config, compares it with `origin/main`, and requests every link in the intro, the anchor included.
- G2, scope: `git diff --stat origin/main` lists only `.upptimerc.yml` and this plan.
- Render check, criteria 2 and 3: pass the `introMessage` read from `.upptimerc.yml` through `snarkdown` 2, the page's Markdown renderer, and confirm that both links come out as `<a href>` with the right URLs.
- Criterion 5 is checked after merge with `curl -sS https://status.openpb.org/`.

Measured on origin/main (294f7eb), 2026-12-27: G1 exits 1 with 3 failures: both links missing, and no "raw data (JSON)" label. `curl` without credentials gets 200 and `application/json` from the stats URL, which runs backend v0.3.0.
