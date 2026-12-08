# 61. Quick filters above every list

Date: 8 December 2026. Status: built for Peter's review (docs/baseline.md, stage 1, item 2).

## Decision

Lists carry the onCourse design system's quick filters: a row of buttons, one chosen at a time, each a question
people ask of that list. A chosen quick filter asks its own question in place of the boxes in the filter panel;
ticking a box sets it aside; All clears both. Tags still narrow either. The choice is kept in the address (`c=`),
so it survives paging, searching and opening a record beside the list.

Every expression is one release 124.2.2 has answered: the existing client's own filters where it has one, and
otherwise tried on the Gippsland demo (below minimum, no tutor, 8 December).

## Left out until tried on a real server

Short courses (no field marks a course as short), Nearly full (needs enrolled against maximum, which the server
cannot compare in one question), Owing money on contacts, and Online on enrolments. Each is listed in
`src/lists/chips.ts` (`NOT_YET`) and added only once the server has been seen to answer it.

The filter panel stays beside the list for now, holding the existing client's filters, saved filters and tags.
