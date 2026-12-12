# 89. Adding someone new at the front desk

Date: 2026-12-12

## Decision

When the person search does not find someone, the desk adds them in place: first name, last name and mobile.
They are then chosen for the enrolment, and the desk carries on.

It uses the full client's own rules, duplicate check and save (`src/people/api.ts`, decision on adding a person):
the same service, the same starting values, nothing stated about the person beyond what was typed.

- If nobody with that name is in onCourse, one press adds them.
- If someone is, they are shown first with phone, email and suburb, to be chosen instead. "None of these" still adds.
- If the check could not run, the form says a duplicate cannot be ruled out, and adding needs a second press.
- Refused and unknown are told apart; an unknown answer is not tried again.

Anything more than a name and a mobile (email, address, date of birth) is the full form, one link away.

## Open, not decided here

- Whether a new person at the desk should also need an email address. The confirmation email cannot reach someone
  without one. Left as the brief has it: name and phone.
- The mobile is asked for but not required, as in the full form. A landline has no field here.
