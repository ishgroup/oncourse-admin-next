# 73. Changing a waiting list entry

Date: 2026-12-09

## Decision

A waiting list entry can change how many places are wanted and its staff notes, through the shared save
(decision 69). What the student wrote is shown and never changed.

## Server code read (`WaitingListApiService`)

A student and a course are required, the number of places must be positive, and each notes field is under 32,000
characters. A save also rewrites the entry's sites, tags and custom fields from the record sent, so the record
goes back as read.

## Not offered here

Changing the student or the course (that is a different entry), sites, tags, and removing an entry.
