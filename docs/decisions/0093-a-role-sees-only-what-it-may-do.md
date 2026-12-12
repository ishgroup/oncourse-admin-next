# 93. Settings, automation and security are hidden from a role the server would refuse there

Date: 2026-12-13

## What happened

A restricted role ("Front desk") was created on the Gippsland demo and signed in to this client. The lists the
server refuses it were already left out. Everything that is not a list was still shown: Preferences, Security,
Automation, Scripts, Tags, Integrations, the export and message templates, AVETMISS export and the rest. Opening
one led to a refusal. To the person it read as "I can see everything". Rule 12 says a role sees only what it may
do; the client was not keeping it for 28 functions.

## Decision

Every function that is not a list now has its own question for the server's permission check
(`FUNCTION_ACCESS` in `src/registry/functions.access.ts`), asked at sign-in with the list questions. A function
is left out of the menu, All areas, the area pages and search when the server answers no.

- **A settings screen asks about changing, not reading.** A settings screen a person can only look at is not
  something they may do.
- **Two ask about reading**, because the server answers yes to the change for every role: AVETMISS export and
  the import templates. Reading is what the role controls there.
- **Six functions have no rule:** Checkout and Batch payment in (enrolling has its own check), Change my
  password, and the three help links. A test holds the list to exactly these.

Each rule was checked on the demo as the Front desk role on 13 December 2026: 27 of the 28 are refused for it and
are now hidden; Timetable is allowed and stays.

## Two related changes

- **Remembered answers are kept with the person's name.** Someone signing in through the existing client on the
  same screen left the last person's answers in place until fresh ones arrived, and for good if a check failed.
  A different name now starts from nothing.
- **A front-line role is one that may enrol and may not see banking** (was: may not see the accounts). The
  server lets every role read the chart of accounts, so the old test never matched a real restricted role.

## What this is not

It is not access control. The server judges every request, as before. This changes what is offered.

It does not hide lists the server lets a restricted role read. Outcomes, accounts, leads, reports and tags come
back for the Front desk role whatever the role screen says. That is the server's behaviour and is with the
developers.
