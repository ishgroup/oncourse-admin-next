# 54. Rollover: the group starts in a chosen week

7 December 2026

Asked for by Peter Maniatis: when rolling a group of classes into a new period, choose the week the group
starts in, rather than being held to a shift worked out from the period that was searched. Tested against the
aim (decision 52): build as asked. It removes the arithmetic people did in their heads, and needs no server
change, because the server's duplicate service takes one shift in days for the whole group.

**Decided**

- Step 2 of the rollover asks for the **week the first class starts**. Any day of that week gives the same
  answer.
- The shift is measured from the chosen class that starts first, not from the first day of the period searched
  (which supersedes the rule in decision 45 of `docs/decisions.md`).
- The shift is always whole weeks, so every class keeps its weekday and the classes keep their spacing.
- The screen says which class leads, the day it would start, and how many weeks everything moves.

**Unchanged**

- The rollover still creates nothing; the save half is not built.
