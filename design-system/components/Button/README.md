# Button

Buttons start actions; there is one primary button per view or panel.

| Class | Use |
| --- | --- |
| `oc-btn oc-btn--primary` | The main action: New class, Save, Charge $3,911.20. `brand` fill, `on-brand` text. |
| `oc-btn` | Everything else: Export, Send reminder, Cancel. `surface` fill, `line` border. |

- Height `size-control` (36px), radius `radius-md`, 14px/500 label, 16px icon before the label.
- Labels are verb-first and two or three words. Put the amount on buttons that move money.
- Disabled buttons drop to 45% opacity and must sit next to text explaining why (for example the empty cart in Front desk).
- Icon-only buttons need `aria-label` and a tooltip.
- On touch screens give the button a 44px hit area; in the Kiosk use `oc-kbtn` instead.
