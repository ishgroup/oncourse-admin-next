# 92. The front desk's summary card carries the main button

Date: 2026-12-13

## Decision

The summary beside the steps follows the design system's Front desk pattern: the student with Change, each class
with its price and a remove button, the total, and the step's one main button. The button's label says what
pressing it does: "Continue to classes", "Continue to payment", "Cash received · $165.00", "Enrol and invoice
$165.00", "Enrol, paid by gift voucher", "Enrol, nothing to pay". The steps keep Back only.

"At the desk today" is shown from the start, empty until the first enrolment. The page uses the full width.

## What stays as it was

- **Two presses to save.** On the payment step the main button opens "Check before you confirm". It never saves
  by itself. While the check is open the summary shows no button and no remove, so Confirm is the only way on.
- **The label describes a payment already taken.** A way of paying other than cash reads "EFTPOS · $165.00". It
  does not say "Charge": this screen records money, it does not take it (decision 86). The guide's "Charge $n"
  waits for the card stage.

## Prices in the summary

Once onCourse has priced the enrolment, each class shows onCourse's figure for everyone enrolling in it. Before
that it shows the class's listed fee for each person, marked "Listed fees. onCourse confirms the price at payment."
A class with no listed fee shows no figure. A discount is noted in words, not as a subtracted amount, because the
priced lines already include it.

The guide's concession line is not here. Concession needs its own decision.

## Rules

`classPrice` and `mainLabel` in `src/quote/deskRules.ts`, with tests.
