# 57. Fixes from the design audit and the motion check

7 December 2026

From the design audit of the whole client and the motion check (both 7 December, reports in `.impeccable/audit/`
and in the conversation with Peter Maniatis, who asked for these fixes).

**Fixed**

- **Phones: the page no longer jumps as it loads.** An empty page stretched the menu to fill the screen and it
  snapped back when content arrived (layout shift 0.08 to 0.17 on five screens; now 0 to 0.02). The menu row
  takes its own height on narrow screens.
- **Today keeps time.** "Now", "on now", "starts in" and the roll states follow the clock to the minute while the
  page stays open; what was fetched for the day does not refetch.
- **No screen slides sideways on a phone.** Screen-reader-only labels inside wide tables escaped their scroll box
  and widened the page (the class page was 637 px on a 390 px screen). Scroll boxes now contain them.
- **Users table on a phone** can be scrolled from the keyboard: its scroll area takes focus and has a name.
- **Front desk's two searches** have names of their own ("Search to find the person", "Search to find the
  class").
- **Filter-panel links** ("Show everything", "Back to the usual filters") are 44 px high.
