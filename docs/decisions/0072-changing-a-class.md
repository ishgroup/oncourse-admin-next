# 72. Changing a class

Date: 2026-12-09

## Decision

A class's page can change its code, minimum and maximum places, whether it is shown on the website and whether it
is open for enrolment, through the shared save (decision 69). A cancelled class offers no change.

## Server code read (`CourseClassApiService`)

`validateModelBeforeSave`: code required, shaped `^\w+(\.\w+)*$`, at most 50 characters, unique within the course;
minimum and maximum places valid, maximum not below minimum; the flags present. `toCayenneModel` writes the class's
own fields, tags, documents and custom fields from the record sent, and does not touch sessions, tutors, costs or
enrolments, so sending the record back as read alters nothing else.

## Not offered here

Dates (they come from the sessions), room and tutors, fee and budget, funding and AVETMISS fields, delivery mode,
web description, tags and documents. Session room and tutor changes are their own save, later.
