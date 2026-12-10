# 85. Tags on courses and classes

Date: 2026-12-10

## Decision

A course's and a class's tags are shown on their pages, by group, and can be changed there. The change goes
through the shared save (decision 69): the record is read again just before sending and only its tags differ.

## What the server does (read in `TagFunctions` and the course and class services)

- A record's tags are a list of tag ids, rewritten from the list sent.
- It refuses a tag that does not exist, a group used as a tag, and a tag from a group that is not for this record type.
- Each group has a rule per record type: a tag may be needed, and a group may allow only one. The editor reads
  these rules from the tag service and says so before sending; the server's own refusal is still shown if it comes.

## What the client is careful about

- **Checklists are not tags to choose.** They share the same list of ids on the record. The editor does not show
  them and sends them back exactly where they were (`tagsAfter`). The same holds for any tag in a group the user
  cannot see.
- **A cancelled class** offers no change, as with its other settings.
- **The website.** Some groups are shown on the college website, so a tag change can move a course there. The form
  says so.

## Not in this change

- Tags on contacts. On a college using Mailchimp, a built-in script acts when a contact's tags change. That is a
  save with an outside effect and needs its own change, with the warning decision 76 requires.
- Tags on other records, and creating or renaming tags (that stays in existing onCourse).

## Proven

Rules and screen are covered by tests (18). On the Gippsland demo, a course and a class read and sent back
unchanged with the server's check-only header were accepted (10 Dec 2026). A real tag change on the demo has not
been made yet.
