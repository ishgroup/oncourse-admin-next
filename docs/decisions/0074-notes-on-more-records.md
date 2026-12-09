# 74. Notes on enrolments, classes, courses and applications

Date: 2026-12-09

## Decision

The staff notes already offered on a contact are offered on an enrolment, a class, a course and an application.
It is the same save as before (adding a note, checked by reading the notes back), at four more places.

## Why this, and not "change an enrolment"

The request was to change an enrolment's notes and status. Read in `EnrolmentApiService`, an enrolment's own
fields are almost all funding, fee-help and AVETMISS reporting values, and changing its status (cancel, transfer)
raises credit notes. Both are held back until a developer works alongside (money and compliance). What staff most
often need on an enrolment is to record what was said or agreed, which is a note. So the simpler version is built.

## Not done

Notes on invoices and payments (left with the money screens), and changing or deleting a note.
