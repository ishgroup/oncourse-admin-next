# 70. Changing a contact

Date: 2026-12-09

## Decision

A contact's page can change who the contact is and how to reach them, through the shared save (decision 69):
first, middle and last name (a company: its name), email, mobile, home and work phone, date of birth, street,
suburb, state, postcode, and whether they may be contacted by email, SMS and post.

## Server checks read (`ContactApiService.validateModelBeforeSave`)

Names (a last name always; a first name unless a company), field lengths, email format, a birth date not in the
future, and that a student is not a company. The form checks the plain ones first; the server's refusal is shown
as given.

## Not offered here

Student and tutor details (USI, AVETMISS answers, working-with-children), tax and business numbers, concessions,
relations, custom fields, documents, tags and merging. They stay on the existing screen. They are still sent back
untouched, because the service takes the whole record.
