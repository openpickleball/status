# Plan: Add Email and Webhooks components (issue #14)

Risk tier: Medium. Two config entries and a docs edit, but the result shows only after merge, and merging too early posts false public incidents. It changes no schedule, workflow, secret, or alert code, so no force-High trigger applies.

Domain skills: django, django-allauth, django-celery, django-ninja-api, python-fastapi, React, Expo, and Brevo: not applicable because this repository holds only Upptime YAML config, generated data, and Markdown docs. frontend-design and impeccable: not applicable because the page's design comes from the `@upptime/status-page` package and is not changed.

## Merge hold

Do not merge until both URLs answer 200 in production. On 2026-12-19 both answered 404: backend#673 merged on 2026-12-16, after the latest release, v0.1.3 (2026-12-13). Merging earlier shows both components as down, opens two public incidents, and emails the maintainers if the SMTP secrets are set. The user chose on 2026-12-19 to prepare the change now, uncommitted and unpushed, and hold it.

Cleared later on 2026-12-19: backend v0.2.0, which includes backend#673, was released at 16:20 UTC, and both URLs answer 200 (see Proof).

## Acceptance criteria

1. The components are, in order (backend ADR 0112): `results-api`, `rating-updates`, `email`, `webhooks`, `web-app`, `partner-docs`, `developer-site`. Email checks `https://api.openpb.org/api/v1/status/email` and Webhooks checks `https://api.openpb.org/api/v1/status/webhooks`. Each expects 200, sets `__dangerous__body_degraded: '"status": "delayed"'`, and uses the same icon as the others.
2. No two components share a check URL.
3. Each new entry has a short comment above it in the style of the existing ones. Email is degraded when an email waits too long to be sent. Webhooks is degraded when OPEN stops sending events to partners, and a partner's own slow receiver does not count.
4. `docs/operations.md` lists `email` and `webhooks` among the component labels, and no longer gives slow email as something the checks can't see.
5. After the deploy, and before merge: both production URLs answer 200 with only `{"status": "ok"}` or `{"status": "delayed"}`.

## Files that change

- `.upptimerc.yml`: the two entries, after Rating updates. No other line changes.
- `docs/operations.md`, "Post an incident": add the two slugs after `rating-updates` in step 2, and replace "wrong ratings or slow email" with "wrong ratings or email that lands in spam".
- This plan.

The README table, `history/`, `api/`, and `graphs/` are generated after merge. Do not edit them.

## Order of work

1. Confirm the gate is red on the unchanged tree (output below).
2. Edit the config, then the operations doc.
3. Run the gate, then the live drive.

## Risks

- Merging before the deploy: see Merge hold. This is the riskiest step.
- The degraded marker is an exact substring, so a missing space after the colon would hide every delay. Both operations are on the same NinjaAPI as the rating status, whose production body has that space. Check the real bodies again for criterion 5.
- A YAML mistake breaks every check. The gate parses the file.
- Chosen not to do: marking a component down when the body is unexpected (the issue asks for the Rating updates pattern), or changing workflows.

## Proof

This repository has no test suite and no checks on pull requests. The gate is derived:

- G1, criteria 1 to 4: `uv run -q --no-project --with pyyaml python <scratch>/gate/check_status.py <worktree>`. Comment wording is checked by review.
- G2, scope: `git status --porcelain` lists only the three files above.

Live drive: serve stub bodies locally and run the pinned Upptime version's status logic (v1.46.5, `src/update.ts`) with each new entry's settings. `ok` gives up, `delayed` gives degraded, and a 404 or 503 gives down. Then `curl` both production URLs and record the result. Before the deploy they answered 404.

Criterion 5, measured 2026-12-19 16:21 UTC, after v0.2.0: `curl` three times on each production URL answered 200 each time with exactly `{"status": "ok"}`, including the space after the colon that the degraded marker needs.

Measured on origin/main, 2026-12-19: G1 exits 1 with 8 failures, including "C4 slow email still listed as unseen by checks", so the phrase is present today and the check can fail. `curl https://api.openpb.org/api/v1/status/ratings` answers 200 with a body starting `{"status": "ok", `.
