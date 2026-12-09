# 77. Adding a student to a waiting list

Date: 2026-12-09

## Decision

A course that allows waiting lists has "Add to the waiting list" on its page: find a student, say how many places
are wanted, add an optional staff note, and add. The course's waiting list is shown underneath and reloads after.

This is the first new record made from a record page. It starts from the course because that is the job: someone
rings about a course that is full.

## Server code read (`WaitingListApiService`, `WaitingListApiImpl.create`)

A student and course are required; the contact must already be a student; places must be positive; notes under
32,000 characters; and a second entry for the same student and course is refused. A college may make a custom
field mandatory, in which case the server refuses and says which. The service answers with nothing, so the client
does not learn the new entry's number: it says "Added" and reloads the list.

## Outcomes

Saved; refused with the server's reason, the form kept; unknown, where the form locks and the person is sent to
the list below to check, so nobody is added twice.

## Not done

Adding a person who is not yet a student (they are added from Contacts first), choosing sites or tags for the
entry, and removing an entry.
