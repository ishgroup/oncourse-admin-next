# 79. A way back on every screen

Date: 2026-12-09

## What was wrong

The owner found no obvious way back in places. Checked across twenty kinds of screen:

- The line in the top bar ("Teach / Classes") was plain text, and was empty on every page outside the menu:
  rooms, waiting lists, the full lists, pricing, rollover, users and others.
- A record offered one small link up to its list, which is not where you came from: opening a student from a
  class and going "back" landed on the Contacts list.
- Area pages, the full lists, pricing, rollover and users had no way back on the page at all.
- The clickable preview has no browser buttons, so there the gap was total.
- Opening a new screen kept the scroll position of the one before.

## Decision

1. **A Back button in the top bar** returns to the screen you came from. It is offered once you have moved on
   from the first screen, since nothing in this client is behind that one.
2. **The top-bar line is a trail of links**, on every page: each step above the page itself is a link, so a
   record leads up to its list and a list outside the menu leads up to All areas.
3. **A new screen opens at its top.** Going back leaves the scroll where the browser restores it.

## Not done

Remembering a list's filters when coming back to it by the trail link (Back does keep them, because the address
holds them). A trail step for the record's own name: the page heading already says it.
