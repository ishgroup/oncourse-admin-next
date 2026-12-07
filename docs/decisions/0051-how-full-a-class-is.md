# 51. How full a class is, in coloured squares

7 December 2026

Asked for by Peter Maniatis: a square for each place in a class, coloured by how full it is, wherever enrolments
are shown.

**Decided**

- One square per place, filled for each enrolment, up to 20 places. Above 20, one bar in the same colours.
  A class with no maximum, or a cancelled class, shows the figure alone.
- Four bands, decided by one tested function (`classFill` in `src/records/classRules.ts`):
  - red: below the class's own minimum to run; with no minimum set, a third full or less
  - amber: under 60% full
  - light green: 60% full or more
  - dark green: 90% full or more
- For a class of 12 with a minimum of 5 this gives 0–4 red, 5–7 amber, 8–10 light green, 11–12 dark green,
  which is how colleges read it.
- The figure ("9 of 12") stays beside the squares and the band is given in words to screen readers and on
  hover, so colour is never the only signal.
- Shown on Today (On today and Coming up), the timetable, the rollover list, the class peek and, larger, on
  the class page, where it replaces the plain bar.
- The four colours are design tokens (`--fill-below`, `--fill-low`, `--fill-good`, `--fill-strong`), each at
  least 3:1 against white.

**Open**

- The cut-offs (60% and 90%) are a first setting. If colleges read "healthy" differently, they change in one
  place.
- The rollover list does not read a class's minimum, so there red means a third full or less.
