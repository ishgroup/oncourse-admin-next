# Stepper

The Front desk progress bar: Student, Classes, Payment, Done.

- Current step: `aria-current="step"`, `brand-soft` fill. Finished steps: `oc-step--done` with a green tick, and stay clickable to go back. Future steps are disabled until their inputs exist.
- After Done, earlier steps lock so a finished enrolment can't be edited by accident.
- Pair it with the running summary card on the right (student, classes, concession, total, primary action). Below 981px the summary moves under the steps; below 641px step labels hide and only numbers show.
