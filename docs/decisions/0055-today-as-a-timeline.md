# 55. Today's classes as a timeline

7 December 2026

Peter Maniatis chose direction 2 ("Timetable board") of four look-and-feel options, and pathway A: take the
timeline and the crisper look, keep the side menu. Tested against the aim (decision 52): the timeline answers
"what is on, where, and what needs me" at a glance, the question front-desk and program staff ask most; it
reads data the client already reads; build as asked. The move to a top bar is not part of this and is not
decided.

**Decided**

- On Today, "On today" shows a timeline by default: a row for each room (site beside it), each session placed
  by its times, a line at the present moment, and each block coloured by its state: on now, roll due, roll
  marked, later, or finished.
- Every block is the class's own link. When the roll is due, "Mark the roll" sits in the block.
- Two sessions that overlap in one room go on separate lines and the room says "Sessions overlap", so a clash
  is seen rather than hidden. Sessions with no room set share a row marked "No room set".
- The hours run 8 am to 6 pm, widened to whole hours to take in any earlier or later session.
- "List" shows the same sessions as before, with everything the list says (places, tutors, notes). On a narrow
  screen only the list is shown; a timeline cannot be read there. One or the other is rendered, never both.
- Placing is a plain tested function (`src/timetable/timeline.ts`); the component only draws what it returns.

**Next**

- The crisper look across the client (tokens and styling), then the timeline on the Timetable page and on
  Mark the roll.
