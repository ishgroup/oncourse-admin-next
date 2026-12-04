# Product

onCourse is the student management system that ISH Group provides to Australian vocational education and training colleges, TAFEs, universities' continuing-education arms and community colleges. This repository is the new admin client: a rebuild of the staff-facing interface that sits beside any existing onCourse instance and uses its existing server unchanged.

Written 4 December 2026 from decisions Peter Maniatis (CEO, ISH Group) made during the build. Not yet reviewed by him as a document.

## Platform

web

## Stack

Vite, React 19, TypeScript strict, react-router 7, plain CSS with design tokens in `src/design/tokens.css`. Served under `/next/` on the same address as the existing client. No server changes.

## Users

- College administrators who create and run courses and classes, enrol students, take payments and issue certificates. They sit at a desk, in the system most of the working day, and many have used the existing onCourse for years.
- Finance, compliance and marketing staff who use a narrower set of functions.
- Roles limit what each person may see; the server decides.

## Product Purpose

Run the whole working life of a college from one place: programs (courses, classes, qualifications), enrolments, people (students, tutors, companies), delivery (timetable, rooms, assessment, certificates), finance (invoices, payments, banking, tutor pay), marketing (discounts, products, leads), compliance (AVETMISS, VET reporting), reports and setup. 79 functions in nine areas.

## Positioning

- An administrator should always know where they are in the platform and have the key things they need to do within reach.
- The new client is offered beside the existing one. Nothing is lost: any function not yet rebuilt opens its existing screen.
- Intended to be rolled out college by college, friendly customers first.

## Operating Context

- Long sessions, dense records: lists of classes, enrolments, contacts, invoices; then a record; then an action.
- Deadlines come from the calendar: class start dates, census dates, payment plans, reporting periods.
- Student-facing, tutor-facing and corporate portals are separate surfaces, planned as a later track.

## Capabilities and Constraints

- Client-side only. The existing API (169 paths) is the contract.
- Each person's list columns and saved layouts come from the server and are shared with the existing client.
- Controls at least 44px high. Fonts bundled, never loaded from an external site.
- Demo runs on TAFE Gippsland demo data. No customer data in the repository or screenshots.

## Brand Commitments

- Use the ish logo colour (indigo, #4050A0) as the guide.
- Peter asked for a lighter, warmer institutional feel in the original design work (December 2026). He has since asked to see four varying directions, so this is under review.
- Calm, credible, low on decoration. No hype.

## Evidence on Hand

- 31 lists run on live demo records in the new client.
- A register of 57 customer requests, including self-service class cancellation for students and corporate access to a company's own classes and people.
- No customer logos, testimonials or usage figures are cleared for use.

## Product Principles

1. Where am I, and what needs me today, are answered on every screen.
2. The record is the truth; the interface does not decorate it.
3. Nothing is lost in the move from the existing client.
4. Rules are separate from screens, and tested.

## Accessibility & Inclusion

WCAG 2.1 AA contrast, full keyboard use, visible focus, reduced motion respected. Australian English. Staff range from daily expert users to occasional casual staff.
