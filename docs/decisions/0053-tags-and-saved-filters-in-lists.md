# 53. Tags and saved filters in lists

7 December 2026

From Anne Flores's feedback, tested against the aim (decision 52) and given "build": colleges flag what matters
with tags and have years of saved filters; without them a list here feels like a step back.

**Decided**

- Each record's tags show as small coloured marks beside its name, from the Tags column the list service
  already sends. The marks carry the tag names in words (screen readers and hover), read from the college's
  own tag tree, so colour is never the only signal.
- The filter panel gains the college's saved filters (the existing filter service, `GET /filter`), titled
  "Saved filters", and its tags (`GET /tag/list`), one group per top-level tag. Ticked tags are sent to the
  list service as `tagGroups`, one group per top-level tag, the way the existing client sends them, so the
  same ticks give the same records.
- A colour from a college's data is used only if it is six hex digits; anything else is dropped.
- A role that may not read tags or saved filters still gets the list, without them. Checklists are not
  offered as tags.
- Ticked tags are kept in the page address (`t=`), so a narrowed list can be bookmarked or shared.

**Left out, by decision**

- Saving a new filter from here. Deferred: colleges' existing saved filters cover most of the need.
- Tag colours as a column of their own. They sit beside the name instead, where the eye already is.

**Not yet proven**

- Against the Gippsland demo: the tag tree and saved filters have been read from the specification and the
  existing client's code, not yet from a live answer.
