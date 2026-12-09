# 69. One way to save a record

Date: 2026-12-09

## Decision

Every save of a record's own fields goes through one shared path (`src/save/`), so each save feature is small and
is reviewed against the same behaviour:

- **Read, check, send.** The record is read afresh. If a field being changed no longer holds what was on screen,
  nothing is sent and the person is told someone else changed it ("moved"). Otherwise the record goes back whole,
  exactly as read, with only the changed fields set. Fields this client does not show are never altered.
- **Three outcomes, told apart.** Saved; refused ("Nothing was saved", with the server's reason); unknown (no
  answer came, so the form closes and no second attempt is offered until the page is reloaded).
- **Nothing is sent until Save is pressed,** and the form says which fields it will save.
- **A role that may not save does not see "Change".** The server is asked; when it does not answer, the control
  shows and the server judges the real save.

Each record type still gets its own pull request, naming its fields and the server checks read for it (rule 9).

## Not done

- No new records, no deleting, no bulk change. Those are separate work.
- Money, banking and AVETMISS fields are not offered for change anywhere.
