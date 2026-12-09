# 75. Changing a room

Date: 2026-12-09

## Decision

A room's page can change its name, how many it seats, and the notes on finding it and its facilities, through the
shared save (decision 69). The form says the two notes can be shown on the college website.

## Server code read (`RoomApiService`)

A save writes the name, seats, site, directions, facilities and link, and rewrites the room's timetable rules,
tags, documents and custom fields from the record sent, so the record goes back as read. The service has no
checks of its own beyond the database's; the form requires a name and a whole number of seats.

## Not offered here

Moving a room to another site, its virtual link, timetable (unavailability) rules, tags and deleting a room.
Sites are not offered yet: a site save rewrites all of its rooms, which should be checked on the demo first.
