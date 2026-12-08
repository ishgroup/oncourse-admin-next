# Chip

Chips filter a list. They replace the classic filter sidebar of checkboxes.

- Core filters: one `oc-chip--on` at a time ("All" is the default).
- Field filters added from "+ Add filter" show as `oc-chip--on` with "✕"; clicking removes them. Give them an `aria-label` that starts "Remove filter".
- "Save view" appears only when filters differ from the default. Saved views use `oc-chip--view` (dashed) in a "My views" row above.
- 13px text, pill radius, 8px gap, wrap onto new lines; never scroll sideways.
