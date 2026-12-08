# Badge

A badge states a record's status in one or two words, with a coloured dot.

| Modifier | Meaning | Examples |
| --- | --- | --- |
| `--ok` | Healthy, live | Visible online, Paid, Passing, Enrolled |
| `--warn` | Needs a look soon | Enabled, Unpaid, Below minimum, 3 left |
| `--bad` | Needs action now | Overdue, Failing, No tutor, Full |
| `--info` | Neutral future state | Upcoming, Scheduled |
| `--off` | Finished or inactive | Completed, Cancelled, Draft |

- One status badge per row. A second badge only for a separate problem (for example "In progress" plus "No tutor").
- Always words, never a dot alone. 12px/500 text, pill radius.
- Warning and problem dots use `amber` and `flame`; text uses the darker `warn` and `bad` so it passes 4.5:1.
