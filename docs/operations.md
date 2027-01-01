# Running the status page

How the OPEN status page works, how to post an incident or a maintenance notice, who can post them, and how alerts reach maintainers. The decision behind the page is recorded in the backend repository (openpickleball/backend#139).

## How it works

- Every 5 minutes, the Uptime CI workflow checks each component in `.upptimerc.yml`. It commits to `history/` only when a component's status changes, and the daily Response Time CI run commits there too. So `lastUpdated` in `history/` does not show when the last check ran: the list of Uptime CI runs does. The page at [status.openpb.org](https://status.openpb.org) is a static site built from those stored results, so it keeps working while OPEN is down, and visitors never reach the checks.
- Each component is up, degraded, or down. Nothing else about OPEN's services is public: no hostnames other than the public URLs, no versions, no error details, and never a database, cache, worker, host, or region.
- When a check fails, Upptime opens an issue in this repository for that component, labeled `status` and the component's slug, and closes it when the component is back. That issue is the public incident. Upptime locks it, so only people with write access can add updates.
- Each component has its own check. Two components never share a URL, because they would always go up and down together and one of them would tell visitors nothing.
- OPEN's pilot hasn't opened yet, and the page says so. It also says that ratings are pilot ratings: they are unofficial and can change. Change the wording in `status-website` in `.upptimerc.yml`, in the README, and here when the pilot opens, on the opening date posted on openpickleball/.github#63, and again when official ratings open (openpickleball/backend#548). Until official ratings open, every version keeps "Ratings are pilot ratings: they are unofficial and can change".

## Who may post

Only people with write access to this repository post incidents and maintenance notices, because a label is all it takes to put an issue on the page:

- The organization owners.
- The `maintainers` team, with the Write role.

No other team gets access to this repository, not even triage: the triage role can add labels, and so could publish an incident. Never add an issue template or form that applies the `status` or `maintenance` label, since a template's labels apply for anyone who opens an issue with it.

## Post an incident

Upptime opens an incident on its own when a check fails. Post one by hand when something is wrong that the checks can't see, such as wrong ratings or email that lands in spam.

1. Open an issue in this repository. Title it with what people notice, in plain words, for example "Rating updates are delayed". The page shows the title and the comments, not the issue's body.
2. Add the label `status` and the label for each affected component: `results-api` (the API component), `rating-updates`, `email`, `webhooks`, `web-app`, `partner-docs`, or `developer-site`. Create a component label the first time it is needed.
3. Lock the conversation right away (Lock conversation, in the issue's sidebar). The page shows every comment on the issue, so an unlocked issue lets anyone post on the status page.
4. Post the first update as a comment: the effect on players, organizers, and partners. Post each later update as a comment too: what is known, what is being done, and when the next update comes. Never include a hostname, version, error message, stack trace, or anything about a player.

Upptime treats an open issue with `status` and a component's label as that component's incident. If the component's check goes down and then recovers while your issue is open, Upptime comments on your issue and closes it. Reopen it if the problem is not over.
5. When it is fixed, post a last comment that says so and close the issue. Use the [incident note template](#incident-note-template) for that comment, or add the note later if the cause is not known yet.

For a security incident, follow the backend's incident response plan (`docs/security/incident-response.md` in openpickleball/backend) first. Its disclosure decision says what may be posted here, and when.

### Incident note template

Every incident gets a note that says what happened, including the ones Upptime opens and closes on its own. Post it within two working days of the incident ending, as the last comment on the issue:

```
**What happened:** <one or two plain sentences, with start and end times in UTC>

**Impact:** <who was affected and what they could not do>

**Fix:** <what ended it, and what will stop it happening again>
```

- Keep the blank lines between the three parts, because the status page joins lines without them.
- If the issue is already closed, add the note there. People with write access can comment on a closed or locked issue.
- A false alarm still gets a short note that says it was one.
- Write for players, organizers, and partners. Leave out hostnames, versions, error messages, and anything about a player.
- For a security incident, wait for the disclosure decision before you post a note.

## Post a maintenance notice

A maintenance notice tells people about planned work. During the window, Upptime does not open incidents for the components it names. When the work is planned, post the notice at least a day ahead.

1. Open an issue in this repository, titled with what will happen, for example "Planned maintenance: API".
2. Add the label `maintenance`.
3. Start the body with this block (times in UTC, ISO 8601):

   ```
   <!--
   start: 2027-01-15T02:00:00Z
   end: 2027-01-15T03:00:00Z
   expectedDown: results-api
   expectedDegraded: rating-updates
   -->
   ```

   List component slugs, comma separated. Leave out a line that does not apply. The page does not show the body, so describe the work in plain words in a comment.
4. Lock the conversation.

Upptime closes the issue when the end time passes. If the work ends early, close it yourself. If it runs over, change the `end` time.

## Alerts to maintainers

- Every incident Upptime opens is a new issue here. Maintainers watch this repository (Watch, then All Activity, or Custom with Issues) to get an email or a GitHub notification for each one.
- Upptime also emails the maintainers when a component goes down and when it comes back. Email is the only alert channel: no alert goes to a chat service (openpickleball/backend ADR 0112). The email goes through Resend SMTP from the sending domain `mail.openpb.org` (the backend's `docs/email.md`).
- Turn it on by setting these secrets under Settings, Secrets and variables, Actions, in this repository. Never write a value in a file here.
  - `NOTIFICATION_EMAIL_SMTP`: `true`.
  - `NOTIFICATION_EMAIL_SMTP_HOST`: `smtp.resend.com`.
  - `NOTIFICATION_EMAIL_SMTP_PORT`: `587`. Upptime upgrades the connection with STARTTLS on this port; it cannot use port 465.
  - `NOTIFICATION_EMAIL_SMTP_USERNAME`: `resend`.
  - `NOTIFICATION_EMAIL_SMTP_PASSWORD`: a Resend API key made only for this repository, with sending access only and limited to `mail.openpb.org`. Never reuse the backend's key, so either can be rotated or revoked alone.
  - `NOTIFICATION_EMAIL_FROM`: an address at `mail.openpb.org`, such as `status@mail.openpb.org`.
  - `NOTIFICATION_EMAIL_TO`: the maintainers' address.
- With these secrets unset, no email is sent, and the incident issues are the only alert.
- The workflows pass only the secrets listed under `secrets` in `.upptimerc.yml`. Changing that list means changing it there and in the `SECRETS_CONTEXT` line of `uptime.yml`, `response-time.yml`, and `setup.yml`, in one pull request. Adding a chat channel needs a new decision first (ADR 0112).

## Workflows and permissions

- The workflows run with the repository's own `GITHUB_TOKEN`. No personal access token is needed. Each workflow reads only at the top level, and each job is given only what it needs: `contents: write` to commit results, `pages: write` and `id-token: write` only in the deploy jobs that publish the page, and `issues: write` for the jobs that run the status check (uptime, response time, and setup), which open and close incidents and close finished maintenance notices. The summary job only reads issues.
- The Uptime timer workflow starts Uptime CI about every 5 minutes (see [The check timer](#the-check-timer)). Uptime CI also keeps its own schedule (`1-59/5 * * * *`) as a fallback, which GitHub runs hours late. The daily workflows run at odd minutes. No schedule starts at the top of the hour, when GitHub starts the most scheduled runs and delays or drops some (openpickleball/backend#544). Times are UTC:
  - Response Time CI: 23:17 (`17 23 * * *`).
  - Summary CI: 00:23 (`23 0 * * *`).
  - Graphs CI: 00:37 (`37 0 * * *`).
  - Static Site CI: 01:43 (`43 1 * * *`).

  Each workflow's `schedule` is the only place its time is set: nothing here regenerates the workflows, so `.upptimerc.yml` has no `workflowSchedule`. Give a new daily schedule its own odd minute, so no two start together.
- The uptime, response time, graphs, summary, and setup workflows commit straight to `main`. A branch rule on `main` must let GitHub Actions push without a pull request.
- The site and setup workflows build the page, upload it with `actions/upload-pages-artifact`, and publish it with `actions/deploy-pages` through the `github-pages` environment. There is no `gh-pages` branch (openpickleball/backend ADR 0112).
- Every action is pinned to a full commit SHA, with its version in a comment.
- The organization allows only the actions on its allowed list, and requires SHA pins. `upptime/uptime-monitor` must be on that list, at the SHA the workflows pin. The GitHub Pages actions are GitHub-owned, which the organization allows. A run that fails at startup, with no jobs, usually means an action is missing from the list. A change to a pinned SHA needs the same change on that list before it merges.
- GitHub Pages uses GitHub Actions as its source (Settings, Pages, Build and deployment), with the custom domain `status.openpb.org` set there. The `CNAME` file is not what sets the domain for an Actions deployment. If the `github-pages` environment has deployment branch rules, they must allow `main`.

## The check timer

GitHub starts this repository's scheduled runs hours late (openpickleball/backend#544), so `uptime-timer.yml` keeps the time instead. Each run waits 5 minutes on the wait timer of the `uptime-timer` environment, starts Uptime CI, and starts itself again. It uses the repository's own `GITHUB_TOKEN`, and no runner is held during the wait.

- **Set up, once, before the workflow first runs.** A repository admin creates the environment with its timer: `gh api -X PUT repos/openpickleball/status/environments/uptime-timer -F wait_timer=5`. If the timer is missing or shorter than 5 minutes, the workflow fails and stops, so it can never restart itself without a pause.
- **Start:** `gh workflow run uptime-timer.yml -R openpickleball/status`. Starting it twice is harmless: only one timer runs at a time, and an extra run shows as cancelled.
- **Stop:** `gh workflow disable uptime-timer.yml -R openpickleball/status`, then cancel the waiting run. `gh workflow enable` and a start bring it back.
- **If it stops on its own,** its schedule starts it again, but that can take hours. Start it by hand.
- **Measure:** list when each check's job started: `for id in $(gh run list -R openpickleball/status -w uptime.yml -L 288 --json databaseId --jq '.[].databaseId'); do gh api "repos/openpickleball/status/actions/runs/$id/jobs" --jq '.jobs[0].started_at'; done`. Don't use a run's `createdAt`: it hides the time a check waited for GitHub to start its job. Most gaps are 5 to 6 minutes. A gap of up to about 50 minutes is accepted when GitHub was late to start a job and the timer went on by itself. A gap with another cause, or a timer that stopped, is a fault. OPEN's backend raises a Sentry alert when no check has succeeded for over 60 minutes (openpickleball/backend ADR 0112).

## Upgrading Upptime

Upptime's own template update and self-update workflows are left out, because they rewrite the workflows and would drop the pins and permissions. To upgrade:

1. Read the release notes of [upptime/uptime-monitor](https://github.com/upptime/uptime-monitor/releases) and compare the [template's workflows](https://github.com/upptime/upptime/tree/master/.github/workflows) with the ones here.
2. In a pull request, update the pinned SHAs and version comments, and carry over any change the new version needs. Keep the schedules here (see "Workflows and permissions"), not the template's top-of-the-hour times.

The page itself is upgraded separately: see [The page build](#the-page-build).

## The page build

The site and setup workflows build the page from `status-page/`, not with Upptime's `site` command. That command installs the latest `@upptime/status-page` on every build and cannot pin or patch it.

- `package.json` and `package-lock.json` pin `@upptime/status-page` and everything it is built with.
- `patches/` holds the changes to the package. The incident page cleans the HTML in comments, because anyone with a GitHub account can write one, and shows only issues labeled `status` or `maintenance`. A patch that no longer fits the package stops the build.
- `build.ts` applies the patches, builds the page, and adds a content security policy. A new outside script, image host, or API needs a change to that policy.
- `page.test.ts` opens the built page in Chrome with a stub GitHub API. It fails if a comment's HTML runs. A failed build or test stops the deployment, and the page that is already live stays up.

To run it, with Node.js 24 and Google Chrome installed: `cd status-page && npm ci --ignore-scripts && npm run build && npm test`.

To upgrade the page, change the `@upptime/status-page` version in `package.json`, run `npm install --ignore-scripts`, fix any patch that no longer applies, and run the build and tests before you open the pull request.

## License

This repository is licensed under Apache-2.0 (`LICENSE`). The configuration and workflows are adapted from the Upptime template, and Upptime's MIT notice is kept in `LICENSE-MIT`.
