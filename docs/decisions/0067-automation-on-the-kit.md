# 67. Automation on the design system

Date: 2026-12-09

## Decision

Scheduled activity becomes **Automation** in the shape of the clickthrough's Automation page: one list of every
installed script, with a status badge, the last run, and the recent runs as small bars; chips for All, Needs
attention and Disabled; a script opens in a panel beside the list.

## What differs from the clickthrough, and why

- **Seven runs, not fourteen.** The server returns at most seven recent runs per script (`LAST_RUN_FETCH_LIMIT = 7`
  in `ScriptApiService`). The column says "Recent runs" and the note says seven. Showing fourteen would need a
  server change, which this client does not make.
- **No "New script", no Enabled switch, no run log.** Scripts are created, switched and run in existing onCourse.
  Switching one on or off is a save with a wide effect and would be its own pull request, if ever. The server
  does not return a run's log output.
- **Badges keep our judgement.** Failing (last run failed), Late or Not run (a fixed schedule that has not run when
  expected), Passing, No runs yet. A custom schedule is never judged late, and an event script is not late for
  being quiet (decision on scheduled activity, unchanged).
- **The run bars are not yet a component in `design-system/components`.** They are taken from the clickthrough page
  and added to `src/ui` as `Runs`, marked as such, to be proposed to product.
