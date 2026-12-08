# Switch

Switches turn a single setting on or off. They replace checkboxes for record settings.

- A `<button class="oc-switch" aria-pressed="true|false" aria-label="…">`; on is `brand`, off is `line`.
- Always inside `oc-setting` with a label and a one-line explanation of what "on" does.
- Changing a switch in a record does not save by itself: it shows the unsaved-changes bar (see RecordPanel).
- Use real checkboxes only for consent and compliance ticks ("Pre-enrolment information given") and row selection.
