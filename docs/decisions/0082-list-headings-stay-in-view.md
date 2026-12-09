# 82. A list keeps its search, filters and headings in view

Date: 2026-12-09

## What was wrong

A list shows fifty rows. Scrolling down Enrolments took the search box, the quick filters and the column
headings off the top, so the columns lost their names and narrowing the list meant scrolling back up.

## Decision

With room on screen (at least 900px wide and 640px high), a list fits the window: its title, search, quick
filters and column headings stay where they are, the "Showing 1 to 50" line and Previous / Next stay at the
foot, and only the rows move. A short list is not stretched.

A smaller or shorter window scrolls as one page, as before: fixing those parts there would leave too little
room for the rows.

It applies to every screen drawn with the shared list layout that holds a table: the five short lists,
Automation and Messages sent. The timetable has no table and is unchanged.

Styles only, in `src/lists/system/list.css`. No rule, no data and no save is touched.

## Cost

About 250px of a 900px window is given to the fixed parts, so seven or eight rows show at once instead of
nine or ten. Accepted: the headings and filters are used on every visit.

## Not done

The full lists ("All filters and columns") and tables inside a record. They use a different layout and are a
separate change if wanted.
