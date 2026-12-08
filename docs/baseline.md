# The baseline: Sambid's workflows, with everything else folded in

Decided by Peter, 8 December 2026: the onCourse design system's clickthrough (Sambid, product) is the baseline for
how this client works. Its shape comes first; what this client already does is fitted into that shape, not beside
it. The build rules do not change: nothing lost, no server changes, checked saves with three outcomes, a role sees
only what it may do.

## Stage 1: the baseline shape

| # | His pattern | What it means here | Status |
|---|---|---|---|
| 1 | **Side menu by job**: Dashboard; Teach (Courses, Classes, Timetable); Front desk (Front desk, Contacts, Enrolments); Money (Invoices); Grow (Marketing, Automation); counts beside items with problems | Replaces the nine numbered areas and the role row at the top. Adds Training (Outcomes, Certificates) and Payments. Kiosk left for its own build. All areas and Existing onCourse stay at the foot | Building |
| 2 | **Quick filters as chips** above every list, each one a question people ask (Classes: In progress, Upcoming, Nearly full, Below minimum, No tutor, Completed) | His chips become the first row of every list. Our saved filters, tags and the existing client's filters move under "More filters" | Next |
| 3 | **List and record side by side**: click a row, the record opens beside it; header, tabs, number tiles, the most useful list, details, actions | Record panel exists (#63); it gains his header, tabs (Overview, Students, Classes, Activity) and number tiles | Next |
| 4 | **Dashboard**: greeting, numbers, Needs you, today's classes | Today already has Needs you in his order; layout and numbers move to his | Mostly there |
| 5 | **Front desk** in four steps with summary and the desk's day | Done (#62) | Done |
| 6 | **Timetable** as a week | His week view becomes the default on narrow screens; our day timeline stays on wide | Next |
| 7 | **New record from the list** ("New course", "New class", "New contact") | Each is a save, so one pull request each, read from the server's code first | Later, one at a time |

## Stage 2: where what we already have goes

| Already built here | Where it lives in his shape |
|---|---|
| Today: On today timeline, Coming up, Scheduled scripts | Dashboard, below Needs you |
| Find anything (Ctrl K) | Top of the side menu, as his search |
| Coloured squares for how full a class is | His "Enrolled" column and the class panel |
| Status badges (five kinds) | Already his |
| Filters, saved filters, tag colours | "More filters" beside the chips; tag marks stay in rows |
| Sort and column layout | Unchanged inside each list |
| Class record: sessions, rolls, outcomes, related lists | Tabs on the class panel; Mark the roll from the class and from Today |
| Contact record: enrolments, invoices, notes, messages | Tabs on the contact panel |
| Price an enrolment, Add a person | Front desk group, and "New contact" |
| Rollover | Teach, from the Classes list ("Roll classes into a new term") |
| Scheduled scripts | Automation |
| Users | Setup, under All areas |
| Reference pages and every function not rebuilt | All areas, and one link to existing onCourse |

## Stage 3: what he has that we do not yet

Owing badge on contacts, nearly-full chip, new-record forms, waiting list at no charge, the kiosk. Each is tested
against the aim before it is built, and anything that saves is its own pull request.
