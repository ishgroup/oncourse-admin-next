# 83. Change a site

Date: 2026-12-10

## Decision

A site's name, street address, website visibility and its three notes on getting there (driving, public
transport, special instructions) can be changed in the new client. It uses the shared save (decision 69): the
record is read again just before sending, only the changed fields differ, and saved, refused and unknown are
told apart.

## What the server does (read in `SiteApiService`)

- Trims the text. Refuses a blank name, a name over 150 characters, and a name another site already has.
- Rewrites the site's rooms from the list sent: a room missing from the list is deleted. The client never
  edits that list here; it sends the rooms exactly as read a moment before the save.
- Rewrites tags, timetable rules, documents and custom fields from what is sent. They go back as read.

## Not offered, and why

- Online or not (`isVirtual`): changing it creates or constrains rooms.
- Administration centre: it decides where banking is done.
- Time zone, country and map position: rarely changed, and a wrong time zone moves every session time shown.
- Rooms: a room is changed on its own page (decision 75). Adding and removing rooms stays in existing onCourse.

## Proven

Tests cover the whole-record send, the stated fields, refusal with the server's reason, no retry on no answer,
and a role without permission. On the Gippsland demo, a site read and sent back unchanged with the server's
check-only header was accepted and left unchanged (10 Dec 2026). A real change on the demo has not been made yet.
