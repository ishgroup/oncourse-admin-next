# Patterns

How the pieces work together. Each pattern is live in the clickthrough demo.

## List and record

- A list page has: title with count pill, the primary "New …" button top right, "My views" row, filter chips, optional bulk bar, then the table.
- Clicking a row (or Enter on a focused row) opens the record in the panel beside the list and highlights the row with `brand-soft` and a 3px `brand` left edge.
- The record panel order is fixed: header (code, title, status badges) → tabs → summary stat tiles → the most useful list (next classes, enrolled students) → settings and details → actions.
- Empty optional fields are hidden behind one "+ Add …" button that says how many are hidden. Never show a column of "No value".
- Each record has its own URL (`#classes-SI30821-101`) so it can be shared.

## Filters and saved views

- Core filters are chips above the table, one selected at a time ("All", "In progress", "Below minimum", "No tutor").
- Tag and field filters come from "+ Add filter": a popover with a search box, grouped options and a count for each. A chosen filter shows as a removable chip ("Site: Parramatta campus ✕").
- "Save view" appears when the filters differ from the default and adds the combination to "My views".
- An empty result says so and offers "Clear filters".
- Test and demo records are hidden by default behind a "Show test data (n)" chip.

## Status

One badge per row, worded for the person reading it.

| Badge | Kind | Used for |
| --- | --- | --- |
| Visible online, In progress, Paid, Passing, Enrolled | ok | Healthy and live |
| Enabled, Unpaid, Below minimum, Payment pending, n left | warn | Needs a look soon |
| Overdue, Failing, No tutor, Full | bad | Needs action now |
| Upcoming, Scheduled | info (brand-soft) | Neutral future state |
| Completed, Cancelled, Draft, Disabled, Refunded | off | Finished or inactive |

Problems that need action also appear in the dashboard's "Needs you" list (eight shown, then "Show n more") and as a `flame` count on the sidebar item.

## Bulk actions

Ticking a row's checkbox shows a `brand-soft` bar above the table: "3 selected", then Email, Add tag, Export and Clear. The header checkbox selects every visible row. Bulk actions confirm with a toast.

## Editing and saving

- Changing a field in a record shows a sticky "Unsaved changes" bar (`warn-soft`) at the bottom of the panel with Discard and Save.
- Leaving with unsaved changes discards them and says so in a toast; real builds should ask first.
- Yes/no settings are switches with a one-line explanation, not checkboxes.

## Forms and validation

- Labels above fields; required fields carry a red asterisk on the label.
- Validate on submit, then live as the person fixes the field. The error sits under the field in `bad`, 12px, and says how to fix it: "Enter a valid email, like name@example.com".
- The first invalid field receives focus. The submit button never disables silently.

## Feedback

- **Toast:** bottom centre, `ink` background, one sentence in the past tense: "Payment recorded on #10421". Actions that change money, enrolments or automation add Undo and stay six seconds.
- **Banner:** for system notices, `brand-soft` with an icon, a bold first phrase that says whether action is needed, a link and a dismiss button.
- **Empty states:** say what's missing and what to do next.

## Front desk (staff)

A four-step flow with a running summary on the right: Student → Classes → Payment → Done.

- Search is focused on arrival; Enter picks the top match. A student who owes money shows a `bad` badge with the amount.
- "+ New walk-in student" needs first name, last name and a mobile or an email.
- Classes show places left (`warn` at 3 or fewer, "Full" offers the waiting list at no charge).
- Payment methods: Card on terminal, EFTPOS, Cash (with change worked out), Bill employer (pick the company), Invoice, pay later. Concession toggles a discount.
- Two compliance checks must be ticked before finishing: pre-enrolment information given, USI sighted or created.
- The Done screen offers Enrol another student first, then Email receipt, Print receipt and Open student record. Every enrolment is logged under "At the desk today".

## Kiosk (students)

- Full screen, no admin chrome, `size-kiosk-control` 60px minimum targets, one question per screen, a "Start over" button on every screen but the first.
- Start screen: two cards, "Enrol in a course" (`brand`) and "Check in for class" (`periwinkle`).
- Enrol: area → course → start date → details → pay by card or at reception. Full dates join the waiting list.
- Check in: search by name or last mobile digits; results show first name and last initial only.
- The Done screen returns to the start after 20 seconds; any screen resets after 90 seconds without a tap.
- Staff leave through a small "Staff: exit kiosk" link; production builds should require a staff PIN.
