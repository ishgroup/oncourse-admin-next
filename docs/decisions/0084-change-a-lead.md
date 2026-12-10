# 84. Change a lead

Date: 2026-12-10

## Decision

A lead's status (open or closed), number of students and next action time can be changed in the new client,
through the shared save (decision 69).

The shared form gains a date-and-time field. It is shown in local time to the minute; left untouched it goes back
exactly as it came, seconds included, so it is never counted as a change.

## What the server does (read in `LeadApiService`)

- Requires a status and at least one student.
- **Assigns a lead with nobody assigned to whoever saves it.** The form says so before saving and asks for a
  second press ("Save and assign to me"). This follows decision 76: a save that does more than was typed asks first.
- Rewrites the courses and products of interest, sites, tags, documents and custom fields from what is sent. The
  client sends them back as read.
- Never stores the note of what was asked for (`studentNotes`): it is read-only on the server.

## Not offered, and why

- The note: the server would silently drop the change.
- Estimated value: a money figure.
- Who it is assigned to, and the courses and products of interest: they need pickers; later, if wanted.

## Proven

Tests cover the whole-record send, the date and time, the assignment warning, refusal, no retry and a role
without permission. On the Gippsland demo, a lead read and sent back unchanged with the server's check-only header
was accepted and left unchanged (10 Dec 2026). A real change on the demo has not been made yet.
