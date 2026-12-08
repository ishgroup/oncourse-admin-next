# KioskCard

Large touch targets for the self-service Kiosk.

- `oc-hcard`: the two start-screen cards, `--enrol` (`brand`) and `--checkin` (`periwinkle`), 28px radius, 34px title.
- `oc-kcard`: one choice per card (area, course, date, student, session), at least 92px tall, 2px `line` border, `brand-soft` when pressed. Dates use `oc-dtile`.
- `oc-kbtn`: 60px minimum, 19px/600; Back on the left, the primary action on the right.
- One question per screen, a "Start over" button in the header, 20-second reset after Done and 90 seconds when idle.
- Flag: white text on `periwinkle` is 3.7:1, so it passes only at 24px and larger. The Check in card's 19px subtitle fails; use `brand` for that card or drop the subtitle before launch.
- Show students' names as first name and last initial only.
