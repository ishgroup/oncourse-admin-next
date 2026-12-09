# 71. Changing a course

Date: 2026-12-09

## Decision

A course's page can change its name, code, status, how people enrol (open, or by application) and whether waiting
lists are allowed, through the shared save (decision 69). The form warns that the status decides whether the
course shows on the college website.

## Server checks read (`CourseApiService.validateModelBeforeSave`)

Name, code, status and enrolment type are required; the code starts and ends with a letter or number, may contain
full stops, is at most 128 characters, and is unique. The form checks the shape of the code; uniqueness is the
server's, and its refusal is shown as given.

## Not offered here

Qualification and units, VET flags, field of education, reportable hours, web descriptions, related courses,
tags, documents and custom fields. They stay on the existing screen and are sent back untouched.
