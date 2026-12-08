# RecordPanel

The record view beside a list, 400px wide (`size-record-panel`).

Fixed order, top to bottom:

1. `oc-panel__head`: code (`oc-code`), title (19px/700), status badges. Below 981px a Back button sits above the code.
2. `oc-tabs`: Overview first; tabs use `role="tab"` and `aria-selected`, and the tab is kept in the URL.
3. `oc-section` with `oc-stats` (three numbers).
4. The most useful related list (next classes, enrolled students, invoice lines) as linked rows.
5. Settings (switches) and details (label/value pairs in two columns).
6. Empty optional fields collapse into one `oc-more` button that says how many are hidden.
7. Actions: one primary button, then secondary ones.
8. `oc-unsaved` appears, sticky at the bottom, as soon as anything changes; Save and Discard.

Never lead with empty fields, and never show "No value".
