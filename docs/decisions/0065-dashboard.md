# 65. The dashboard, in the design system's shape

Date: 9 December 2026. Status: step 2 of decision 63.

Today becomes the design system's Dashboard, built only from `src/ui`: a greeting with the day, how many things
need you and how many sessions are on; Quick enrol and Add a person; four numbers; Needs you as one row per
record saying what is wrong, with its badge; and today's sessions with time, room and tutor ("No tutor" in red).
The menu item is named Dashboard, as in his menu.

## Where it differs from his, and why

- **Numbers are counts, not money.** His shows "Invoiced this month $181,118" and "Outstanding $77,861". The
  server cannot add up amounts in one question, and adding them here would mean reading every invoice. The tiles
  count instead: enrolments in the last 7 days against the week before, invoices this month, sessions this week,
  overdue invoices. No sparklines, for the same reason (each needs a figure per day).
- **New class** is left out: classes are not created in this client yet. Add a person takes its place.
- **Needs you** shows up to five of each kind and says each list has the rest, rather than every record.

## Taken off the page, and where each is now

- The day's timeline by room (decision 55): first candidate to come back, in his card's style, if Peter wants it.
- Find a person: the search in the top bar.
- The task cards: Quick enrol here; the rest are in the menu.
- Scheduled scripts, latest: a failing script is now a row in Needs you; all scripts are under Automation.
