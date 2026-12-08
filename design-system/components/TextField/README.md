# TextField

Text inputs with a visible label above, and an error message below when needed.

- `oc-field` wraps a `<label for>` and an `oc-input`. Required fields add `<span class="req">*</span>` to the label.
- Input height 40px, 16px text (stops iOS zooming), `line` border, `brand` border and `brand-soft` ring on focus.
- Errors: set `aria-invalid="true"` on the input and put `oc-error` text under it. Say how to fix it.
- Search uses `oc-search` (filled `surface-2`, icon on the left, 38px). The global search in the top bar opens with ⌘K / Ctrl+K and shows results grouped by type.
- Placeholders are examples ("e.g. Hospitality and tourism"), never the label.
