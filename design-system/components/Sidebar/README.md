# Sidebar

The permanent main navigation. It replaces the classic hamburger menu and its module explainers.

- Order: Dashboard; **Teach** (Courses, Classes, Timetable); **Front desk** (Front desk, Kiosk mode, Contacts, Enrolments); **Money** (Invoices); **Grow** (Marketing, Automation); Settings pinned to the bottom.
- Group labels: 12px `faint`, sentence case. Items: 18px icon + 14px/500 label, `radius-md`.
- Current page: `aria-current="page"`, `brand-soft` fill, `brand` text. Breadcrumb in the top bar repeats "Group / Page".
- Counts of problems (overdue invoices, failing scripts) use `oc-nav__count` in `flame`.
- 981–1180px: collapse to a 68px icon rail with tooltips. 640px and below: a drawer opened by a menu button.
- Every item opens in the same tab.
