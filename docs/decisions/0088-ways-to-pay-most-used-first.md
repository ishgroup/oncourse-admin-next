# 88. Ways to pay at the desk: large buttons, most used first

Date: 2026-12-12

## Decision

At the front desk the college's ways to pay are shown as large buttons side by side, the most used first, with
"Pay later" last on a row of its own. Each is still a radio button underneath, so the keyboard and screen readers
work as before.

"Most used" is counted from the college's 200 most recent payments (`PaymentIn`, the way of paying only; no
amounts, no people). It is used for the order and nothing else. If the role may not list payments, or the request
fails, the order is the one the college set its ways to pay up in.

The sentence under each button ("Already taken at the desk. This records it.") is said once under the group.

## Not in this change

Card. A card button appears with stage 4, first and selected by default, as the brief asks.
