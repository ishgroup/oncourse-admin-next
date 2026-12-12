# 91. The front desk's student step, to the design system

Date: 2026-12-12

## Decision

The student step follows the design system's Front desk pattern (`onCourse-UI-Design-Guide.md`, "Front desk"):
one large search box, each person found as a row with initials, name, email and mobile and a primary "Select",
what they owe as a badge, and "+ New walk-in student" as a row of its own. A new person needs a first and last
name and a mobile or an email.

Search now also matches a mobile (typed with or without spaces) and a full name typed as two words.

## Two departures from the guide, agreed with Peter on 12 December 2026

1. **No "Recent students" on an empty search.** The guide lists five people, some with an amount owing, before
   anyone has typed. At a counter the person being served can often see the screen. Nothing personal is shown
   until staff search, and the owing badge appears only beside a person found.
2. **Enter picks only when there is exactly one match.** The guide has Enter pick the first match. With two people
   of one name that enrols the wrong one in a keystroke.

Text on this step is at least 16px and Select is 44px high, as the front desk brief requires; the guide's
secondary lines are 13px.

## What it reads

- People: `Contact` by first name, last name, email or mobile (four columns).
- Owing: one request for the people found, `Invoice` with an amount owing, summed per person. It is a label. If the
  role may not see invoices, or the request fails, people are shown without it.

Nothing new is saved. Adding a person uses the same save as before (decision 89), now with an email field.

## Shared code

`Finder` (used by the pricing screen) is untouched. The desk has its own `DeskPeople`.
