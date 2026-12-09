# 78. Marketing shows messages sent

Date: 2026-12-09

## Decision

"Marketing" in the menu opens **Messages sent**: recent sends, each with its channel, when it went, how many
people it went to and whether any failed, in the design system's list shape with a panel beside it. Read only.
The old marketing area page stays one link away ("More in marketing").

## Why not the clickthrough's campaigns page

The design shows campaigns that are drafted, scheduled, sent and tracked for opens. onCourse records none of
that: it holds one message per person, with a subject, channel, status and time. Drafts, scheduling and open
rates would need a server change, which this client does not make.

## How a "send" is worked out

Messages with the same subject, channel and source are one send while each is within ten minutes of the one
before. It is an estimate, and the page says so. Checked read-only on the demo on 9 December 2026: 95 messages,
all single messages with status "sent", and the five columns the page asks for are all answered.

## Privacy

The page asks for subject, channel, status, time and source only. No recipient is read. Who a send went to is
in the Messages list, behind that list's own permission.

## Not done

Composing or sending a message, SMS credit, templates and mailing-list tags.
