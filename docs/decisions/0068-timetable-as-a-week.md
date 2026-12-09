# 68. Timetable as a week

Date: 2026-12-09

## Decision

The timetable shows one week, Monday to Sunday, in day columns as the clickthrough draws it: today marked, a card
per session with its start time, class, room and tutor, and the session opening in a panel beside the week. It
replaces the fortnight of day tables.

- Monday to Friday always show; Saturday and Sunday show only when something is on that day.
- A session with no room or no tutor has an amber edge, and a chip filters the week to those sessions.
- The panel holds what the old rows held: when, where, tutors, how full the class is, and for a session that has
  started, whether its roll is marked, with a link to mark it. It links to the class.
- Under 900px wide the columns stack into one.

## Why

It is the shape admins know from existing onCourse and the shape Sambid designed. A week of columns is easier to
scan for a gap than fourteen tables. Nothing is lost from the old rows; it moves to the panel.

## Not done

- The session card is not yet a component in `design-system/components`; it is in `src/ui` as `SessionCard`,
  taken from the clickthrough page, to be proposed to product.
- No change to sessions here: moving, adding or rostering stays in existing onCourse.
