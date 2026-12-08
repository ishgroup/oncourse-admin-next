# 60. The menu is grouped by job, and the role row is gone

Date: 8 December 2026. Status: accepted by Peter Maniatis.

## Decision

The side menu follows the onCourse design system: Today, then groups named for the work (Teach, Front desk,
Training, Money, Grow), each holding the few places people go most. Invoices and Automation carry a count when
something needs acting on (overdue invoices, failing scripts), asked only when the role may open that list.
All areas and Existing onCourse stay at the foot, so every function is still reached (rule 2).

The row of role views at the top (Everything, Front desk, Programs, Training, Finance) is removed. It narrowed the
menu a second way and, in Peter's words, double dipped. What a role may not open is still left out of the menu,
because the server decides it; that was never the role row's job.

Training (Outcomes, Certificates) and Payments are added to his menu, because two colleges' records show them in
daily use. The kiosk is left out (decision 59).

## What changes

- The nine numbered areas leave the side menu. Area pages, their colours and numbers remain under All areas and on
  each list's header until the list headers move to the design system's shape (docs/baseline.md, stage 1).
- Today shows everything it watches, for everyone, instead of what the chosen role watched.

Replaces decision 45 (a view for each job). This is stage 1, item 1 of docs/baseline.md.
