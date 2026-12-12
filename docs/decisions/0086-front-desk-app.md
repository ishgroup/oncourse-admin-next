# 86. The front desk as its own app

Date: 2026-12-11

## Decision

The front desk enrolment screen is also built as a small app of its own, from this repository, served beside the
full client: the full client under `/next/`, the front desk app under `/desk/`.

It is the same screen. `DeskPage` and everything under it (sign-in, the layer that talks to onCourse, the checkout
logic, the design system) are imported by both apps, not copied. A fix to shared code is made once.

## What is separate

- Its own page (`desk.html`), entry point (`src/desk/main.tsx`) and build (`vite.desk.config.ts`, into `dist-desk`).
- Its own frame (`DeskShell`): the college's name, who is signed in, sign out, and one link to the full client.
  No menu, no search, no trail.
- Its own address. The image carries both builds; each can be given its own deployment pinned to its own build,
  so releasing one does not move the other.

## What is shared, and the one change to shared code

A link from the desk screen to another screen (all enrolments, add a person, price an enrolment, a record) goes
through `FullLink`. Inside the full client it is the same in-app link as before. In the front desk app it opens
that screen's address in the full client. The front desk app has no other screen: any other address shows the desk.

The college's name is read from the existing preference service (`college.name`). It is a label: if it cannot be
read, the app works without it.

## Not in this change

Card payment, the brief's screen changes, and deployment. Each is its own pull request. The front desk screen in
the full client (`/next/desk`) behaves as before, and a test holds that.

## Why

Desk staff key most of a community college's enrolments. An app with one job and no menu is quicker to learn and
gives a college a reason to put desk staff on a narrower onCourse role. That role is set in onCourse; this app
changes what is shown, never what the server allows.
