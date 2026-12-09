# 80. Search as you type

Date: 2026-12-09

## What was wrong

Every search box needed a button press, and the search in the top bar, which says "Search courses, classes,
people, invoices", only found screens by name. Typing a student's name there found nothing.

## Decision

1. **The top-bar search finds records as you type:** people, courses and classes by name or code, and an invoice
   by its whole number, a few of each, above the screens that match by name. Choosing one opens its page.
2. **A list narrows as you type** (the short lists and the full lists). The Search button stays for those who
   press Enter.
3. **The finders** on the front desk, pricing and waiting list show results as you type.

## Rules it keeps

- **It waits for a pause** (300 ms) and for two letters, so each keystroke is not a request to the server, and an
  answer to an earlier wording is dropped.
- **What is typed is always quoted,** as before, so it cannot alter the question asked of the server. An invoice
  is only looked for when the whole entry is a number.
- **A role only searches lists it may open.**
- **Typing does not fill the Back history:** the address is replaced as you type, so Back leaves the list in one
  step.
- Read only.

## Not done

Searching enrolments, payments or other record types from the top bar; recent searches; ranking across kinds.
