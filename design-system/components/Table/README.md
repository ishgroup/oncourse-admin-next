# Table

The list view: a checkbox column, a two-line primary column, one status column, then the few columns people scan.

- First column: code in `oc-code` (monospace, muted) above the name (14px/500). Contacts show email or mobile as the second line, never date of birth.
- Second column is always status: one `oc-badge`, plus a second only for a separate problem.
- Capacity is an `oc-progress` bar with "enrolled/max", never two separate number columns.
- Merge yes/no columns (Cancelled, Web visible, Enabled) into the status badge.
- Rows: 11px × 14px padding, hover `surface-2`, selected `brand-soft` with a 3px `brand` left edge. Rows are focusable (`tabindex="0"`) and open with Enter.
- Ticking rows shows `oc-bulk` above the table with Email, Add tag, Export and Clear.
- Below 641px, hide every column after the second.
