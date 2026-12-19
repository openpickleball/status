# Plan: Run the checks every 5 minutes from a wait timer (openpickleball/backend#544)

Risk: high. It is a scheduled workflow that starts itself.

## Acceptance criteria

1. Once the chain is started, Uptime CI is started about every 5 minutes without GitHub's schedule, a new vendor, or a stored token.
2. At most one chain runs at a time, however many times it is started.
3. If the wait timer is missing or shorter than 5 minutes, the chain stops instead of looping without a pause.
4. If one dispatch of Uptime CI fails, the chain goes on and the run is marked failed.
5. The daily workflows are not blocked or cancelled by the wait.
6. `docs/operations.md` says how to set up, start, stop, and measure it.

## Files that change

- `.github/workflows/uptime-timer.yml` (new): waits on the `uptime-timer` environment's 5 minute wait timer, starts Uptime CI, then starts itself. Its own concurrency group.
- `docs/operations.md`: the steps above.

`uptime.yml` does not change. Its own schedule stays as a fallback.

## Order of work

Workflow, then script tests with a stub `gh`, then docs.

## Risks

- A loop with no pause. The job reads the environment's wait timer first and stops if it is under 5 minutes. Naming an environment that does not exist creates it with no timer, so this can happen.
- The chain breaks (a GitHub outage, a failed self-start). The timer's own schedule starts it again, but that schedule is the one that runs hours late.
- The timer cannot run from a pull request: GitHub starts a workflow by dispatch only once it is on `main`. The real proof is 24 hours of runs after merge.
- GitHub's terms limit load on Actions. Whether to run this is the owners' decision.

## Not done

- A job that sleeps or loops for hours: it holds a runner the whole time.

## Proof

`actionlint`, the script against a stub `gh` (good timer, no timer, short timer, failed check dispatch, failed self-start, a timer read that fails once and then works, one that always fails), and the guard's query against the real API.
