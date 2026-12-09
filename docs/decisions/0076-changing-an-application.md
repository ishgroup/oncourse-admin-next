# 76. Changing an application, and saves that send something

Date: 2026-12-09

## Decision

An application's page can change its status (New, In progress, Offered, Rejected, Withdrawn), the date to enrol
by, and the reason, through the shared save (decision 69).

**A save that sets off something that cannot be undone asks first.** onCourse's built-in script "Send application
decision" emails the student when an application becomes Offered or Rejected. So when the status is changed to
either, the first press of Save shows what will be sent and to whom, and only a second press ("Save and send")
saves. Changing the choice after the warning asks again. This is now part of the shared save, for any later save
that sends something.

The owner decided on 9 December 2026 that the new client may make saves that send a message. The earlier rule
"drafts only; nothing is sent" still holds for anything the client composes itself.

## Server code read (`ApplicationApiService`, `ish.script.sendApplicationDecision`)

A save writes the status, fee override, enrol-by date and reason, and rewrites tags, documents and custom fields
from the record sent. The student and course cannot change. An accepted application's status cannot change. The
script sends once per application (it marks the confirmation as sent).

## Not offered here

The fee offered (money), "Accepted" as a choice (an application is accepted by enrolling the student), tags,
documents and deleting an application.
