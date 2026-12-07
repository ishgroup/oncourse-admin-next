# Decisions

Recorded so the reasoning is not lost. This file holds decisions 1 to 45 and is kept as written.
**New decisions go in `docs/decisions/`, one file each, from number 46.** Do not add to this file.

## 4 December 2026

**1. Client only.** The server, database and API definitions are not changed by this work. Decided by Peter Maniatis.

**2. Separate private repository, served beside the existing client.** The new client lives here and is to be served on the college's onCourse address under `/next/`. The existing client and the API stay where they are. Chosen over a module inside `ishgroup/oncourse` (public, and it would change the server package) and over building inside `client-html` (inherits its older form, routing and styling libraries).

**3. Link-through until rebuilt.** Every function on the existing menu (79 at release 124.2.2) is listed here and opens the existing screen until it is rebuilt. The client is therefore usable from the first slice.

**4. Nine areas.** Programs, Enrolments, People, Delivery, Finance, Marketing, Compliance, Reports, Setup, plus Today and All areas. The assignment of each function to an area is in `src/registry/functions.data.ts` and is open to revision.

**5. 'My view' storage.** Start in the browser. During the foundation slice, test whether the server's existing saved-filter store can hold it. Only if that fails, raise a one-line preference addition with the developers as an ordinary request.

**6. Owner and reviewer.** Peter Maniatis, for now. Before the client is used by any college with live data, a developer reviews the foundation, in particular sign-in and permissions.

**7. Sign-in and permissions.** The client shows nothing until a protected server path confirms there is a session (`POST /a/v1/access`); the person's name comes from `GET /a/v1/login`. A signed-out person is sent to the existing onCourse sign-in page; this client does not handle passwords. A function is hidden when the server says the user may not list the record type behind it (`POST /a/v1/access`). Functions with no record type behind them, such as Preferences, are always listed. The server remains the judge on every request.

**8. Image and registry (demo).** Each merge to `main` builds a small web server image and publishes it to GitHub's container registry under `ishgroup`. The package is public so the cluster can pull it without a stored credential; it holds only the built client, which any browser opening `/next/` receives anyway. This is for the Gippsland demo. Before the client serves a college with live data, the image moves to the ISH registry in AWS, set up by the engineers. Decided by Peter Maniatis, 4 December 2026.

## 9. One list screen, driven by the server's own list service

Every list in the client is drawn by one screen (`src/lists/ListPage.tsx`) from the existing list service
(`GET /a/v1/list`), which already returns the columns each user has chosen and the records they may see.
A record type is added as an entry in `src/lists/definitions.ts`, not as new screen code.

Verified against release 124.2.2 on the Gippsland demo before building:

- A row carries one value for every column that is visible or marked system, in column order.
- Search is the server's own expression language only; plain words are refused. The client builds the
  expression from typed text and escapes quotes and backslashes (`buildSearch`, tested).
- Not every shown column can be searched. `uniqueCode` on classes is refused; `code` and `course.code` work.
- Sort order is not a request parameter. It belongs to the user's saved table layout, which this client does not
  change yet, so lists appear in the order last chosen in the existing client.

First increment: Classes, Courses, Contacts. Read only. Rows open the existing record screen. Not yet built:
filters, tags and checklist colours, sorting, column choice, bulk actions, the record pane.

Reads that get no answer at all (a dropped connection, as happens briefly during a deployment) are retried
three times over about four seconds. An answer from the server is never retried. A permission check that
fails is treated as not known, so the function stays visible and the server decides on the real request.

## 10. Which lists are switched on, and how lists look

A list is switched on here only where the existing screen opens unfiltered, so the new list and the screen it
replaces always show the same records. That gives 31 lists. Functions that open with a filter (Students, Tutors,
Companies, Quotes, Traineeships, Units of competency, the sold-item lists) wait for filters.

Search fields were each accepted by release 124.2.2 on Gippsland. Two server behaviours to remember: a shown
column is not always searchable, and a text search on a number field (`invoiceNumber`) makes the server fail
with a 500 rather than refuse. Invoices are therefore searched by contact name and description, not number.

Style follows the brief Peter set for the design work: the ish indigo as the one brand colour, on a lighter,
warmer institutional ground. Lists are set like a class roll: ruled rows, the heading row stays in view, dates
on one line with the time beneath, amounts and counts aligned right, and values that mean "nothing here"
(no, $0.00, not set) printed quieter. Dates use the viewer's time zone for now; the college's own zone, which
the server sends with each class, is still to be applied.

Screenshots in `docs/screens/` are drawn from invented records, never from a college.

## 11. Design direction: wayfinding

Peter chose this on 4 December from four directions compared side by side (wayfinding, term planner, class roll,
course guide). It replaces the warmer serif look described in decision 10; the list behaviour there still holds.

The idea is campus signage. The nine areas are numbered 1 to 9 in a fixed order and each has one colour. The number
and colour appear the same way everywhere: in the rail, on the Today board, and in the band at the top of every page
inside an area, which also says "You are here" and carries that area's lists as tabs. The ish indigo is the brand
colour and the colour of area 1, Programs.

Rules that follow:

- Area colours and numbers come only from `src/design/tokens.css` and the order of `AREAS` in the registry. Do not
  reorder areas casually: people will learn the numbers.
- Area colour marks place only. It is never used for status. Status keeps its own colours (attention, success).
- White text must pass 4.5:1 on every area colour.
- The numbers are decoration for sighted users; the area name is always the label.
- Type is Barlow, with Barlow Semi Condensed for headings and numerals. Both are bundled.

Not carried over from the comparison canvas: the "needs you" counts on the Today tiles. Those were illustrative.
The tiles show how many lists run here instead, which is true today. The counts arrive with the decision queue.

`PRODUCT.md` records the product facts the design work drew on. It was written from Peter's decisions and has not
yet been reviewed by him as a document.

## 12. Opening quickly

Checked live on 5 December: the 34 permission questions asked at every page load took several seconds in total
when the server was slow to answer (up to a second each), and the client showed nothing until all had answered.

Now one answer decides signed in or out and the client opens. The rest arrive in the background and are kept
for the browser session, so later page loads start with them. This changes only which menu entries are hidden;
the server still judges every real request. A person with a restricted role may see an entry for a moment on
their very first load before it is hidden. If they open it in that moment, the server refuses and the list says so.

The link to a record sits on the first column that tells rows apart, not always the first column. On Invoices
that is the invoice number, not Type. The rule is `linkColumn` in `src/lists/rules.ts`.

## 13. Filters, and a correction to decision 10

Decision 10 said a list here shows the same records as the screen it replaces because only unfiltered screens were
switched on. That was wrong. Most existing list screens start with filters already ticked (Classes starts with
current, future, self-paced and hybrid; Invoices with unpaid; Enrolments with current active), so the lists here
showed more than the existing screens did. On the demo data: Invoices 59 here against 1 there, Payments In 53
against 6, Enrolments 44 against 24, Classes 83 against 80.

Lists now carry the existing client's built-in filters (`src/lists/filters.data.ts`, copied from release 124.2.2:
114 filters across 32 record types) and start with the same ones ticked. The expression is built exactly as the
existing client builds it. All 114 were accepted by the Gippsland server on 5 December 2026.

- Filtered lists are asked for with POST, the only form of the list service that accepts a filter. On the server
  this is a read with a read-only context and saves nothing (EntityApiImpl.getAll).
- Functions that open with a filter are now lists too: Students, Tutors and Companies are the contact list with
  that filter on; likewise Quotes, Traineeships, Traineeship courses, Units of competency, Voucher types and the
  three sold-item lists. 42 lists in all. VET reporting is a different screen and waits for Compliance.
- An existing-client address is read as that client reads it. Its Traineeships link asks for "Self paced classes",
  which does not match the filter named "Self-paced classes" there, so it does not here either.
- The ticked filters are held in the page address only when they differ from the starting ones.

Not yet built: filters a person has saved for themselves, and tags. The existing client also remembers each
person's last ticked filters; this client starts from the usual ones each time.

## 14. The class record, read only

The first single-record page: `/list/classes/<id>` (and the same under Traineeships), reached from the class list.
It reads the existing class service and its parts (timetable, tutors, budget), each on its own so a slow or refused
part never hides the rest. The class's enrolments come from the enrolment list, so they show the columns each
person already chose. Nothing is written: "Edit in existing onCourse" opens the existing class screen.

The rules are in `src/records/classRules.ts`: where a class stands (cancelled outranks everything), how full it is,
and the one note worth making about that (below the minimum to run, full, or over the maximum).

Checked on Gippsland (release 124.2.2):

- A class that does not exist answers 400 from the class and tutor services, and an empty list from the timetable.
- The budget service fails with a server error (a null pointer) when asked about a class that does not exist.
  The page therefore asks for the parts only after the class itself has loaded. Worth raising with the developers.
- Coded values arrive already worded for people ("With Sessions", "Per enrolment") and are shown as they come.

Not yet on the page: attendance, assessments, the training plan, documents, notes, tags, discounts and payment
plans, VET fields, and the cost totals the existing budget tab works out. Times are in the viewer's time zone.

Other record types still open the existing record screen (`recordHere` in `src/lists/definitions.ts`).

## 15. Record pages for courses, contacts, enrolments and invoices; a shared frame

Four more read-only record pages, and the class page moved onto the same frame (`src/records/kit.tsx`):
the area band with the way back to the list, "Edit in existing onCourse", loading and failure states, and the
record's parts drawn only once the record has loaded.

- Records link to each other inside this client: an enrolment to its student and class, an invoice to its contact
  and to the class on each line, a class to its course, a course to its classes, a contact to its enrolments and
  invoices. A link is plain text when the person may not open that kind of list.
- Related records come from that type's own list with a search on a numeric id (`courseClass.id == 29`), so they
  show the columns the person already chose. All five such searches were accepted by Gippsland on 5 December 2026.
- **Privacy.** The contact service also returns a tax file number and equity details (disability, indigenous
  status, language and the like). This client does not read or show them. A test fails if they ever appear.
  Showing any of them needs a deliberate decision about who may see them.
- Students, Tutors and Companies open the same contact page. Which pages exist is one table
  (`RECORD_PAGES` in `src/records/RecordRoute.tsx`), checked by a test against the lists that claim a page.

Not yet on these pages: a tutor's classes, a company's people, a contact's notes, documents, messages and
relations; an enrolment's assessments and VET fields; taking or allocating a payment on an invoice.

## 16. Class record: attendance, assessments, training plan

Attendance is summarised per student from the class's attendance service and its timetable.

- Only sessions already held are counted. A session still to come is neither absent nor unmarked.
- A part attendance counts as attending.
- The rate is of marked sessions only. Unmarked rolls lower nobody's rate; they are counted separately, as work to do.
- A student with nothing marked has no rate, not 0%.

This is a working figure for staff. It is not a compliance figure: funding and visa reporting each define
attendance their own way, and that has not been looked at.

Checked on Gippsland on 5 December 2026: the attendance service's shape, on a class with 18 marks, all "Unmarked".
The assessment and training plan services answered with empty lists; the demo has no class with either, so those
two sections follow the published definitions and have not been seen with real records.

## 17. Sorting by a column heading, and the client's first write

Clicking a heading puts the list in that column's order; clicking again reverses it. The first click gives the
order people expect: A to Z for words, lowest first for numbers, newest first for dates.

The list service takes no sort order with a request. It sorts by the signed-in person's saved layout for that
record type, which is how the existing client sorts too. So a click here saves the new order to that layout
(`PUT /a/v1/list/column`) and then asks for the list again from the first page.

- This is the first thing this client writes. It writes the person's own layout preference and nothing else: no
  college record is touched (UserPreferenceService.setTableModel, release 124.2.2).
- The layout is saved whole. Everything but the order is sent back exactly as it came, because the server
  discards a saved layout whose columns do not match its own and falls back to the default columns.
- The order is shared with the existing client, in both directions, and across lists of the same record type:
  sorting Students also sorts Contacts, Tutors and Companies.
- Only columns the server marks sortable get a clickable heading. Where a column is made up of several stored
  fields (a name, a class code), the server's own list of fields to sort by is sent with it.
- One ordering at a time. The existing client can stack several; a click here replaces them with one.

Checked on Gippsland on 5 December 2026 by reading only: the list answer carries the saved order, each column's
sortable flag and its fields to sort by. The save itself was not tried against the real server before the pull
request, because it changes a person's saved preference; it was built from the server code and its definition.

## 18. Five more records: applications, waiting lists, payments, sites and rooms

Decided 5 December 2026.

Ten record types now open in this client. The five added here are read-only, like the others, and each still has
its link to the existing screen for editing.

- An application says who it is waiting on. "New" waits on the college, so it asks for attention. "Offered" waits
  on the student and shows the fee offered and the enrol-by date. A fee of nothing is shown as $0.00, because a
  fully funded place is an offer in its own right; no special fee at all is said in words.
- A payment is "Received" only when its status is Success. It shows which invoices it paid, anything left over
  that is not against an invoice, and whether it has been banked.
- A site shows its rooms and seats from the site record itself, then the classes held there. A room shows its
  classes and a way to its site. The room record carries the site's number but not its name, so the link reads
  "Open the site".
- Custom fields are not shown yet. The services return them by key, not by the label a person chose, and showing
  keys would be noise. They need the field definitions read first.

Checked on Gippsland on 5 December 2026 by reading only: the waiting list, payment, site and room services and
their fields, and the three searches the related lists use (`room.site.id`, `room.id`, and `course.id` on waiting
lists). The demo has no applications, so the application page is built from the service definition and has not
been seen against a real record.

## 19. Eleven more records, and a clickable preview

Decided 5 December 2026.

Twenty-one record types now open in this client. The eleven added here are read-only: qualifications, units,
messages, outcomes, payments out, banking deposits, accounts, transactions, corporate passes, voucher types and
sales.

- An outcome with status "Not set" reads "Not marked yet". It is not shown as a failure. An outcome with no unit
  is titled "Outcome for the whole class".
- A payment out lists the credit notes it paid as positive amounts; the service sends them negative.
- A banking deposit shows its total and how much has been checked against the bank.
- Two more values the services send are deliberately not read or shown: a corporate pass's password and a
  voucher's code. Each works like money. The page says so and points to the existing screen. Tests enforce both.
- A message shows its plain text. The service also sends an HTML version, which is not rendered.

The clickable preview (`npm run preview:build`) is the real client answered in the browser by the stand-in
server the tests use, with an invented college. It exists so a change can be looked at and clicked through
without a deployment. It proves layout and flow, not server behaviour.

Checked on Gippsland on 5 December 2026 by reading only: all eleven services and their fields, and the five
searches the related lists use.

Not rebuilt at that point, because the demo had no records of these kinds to check against: faculties,
documents, assessment tasks and submissions, certificates, student feedback, prior learning, tutor pay,
discounts, leads, products and memberships. Decision 20 covers ten of them.

Also fixed: the web server redirected `/next` to an address carrying its own internal port, which cannot be
reached from outside. Redirects are now relative.

## 20. The last ten record types the demo can show

Ten more records are read-only pages here: faculties, discounts, products, memberships, assessment tasks,
assessment submissions, leads, prior learning, certificates and tutor pay. That makes thirty-one. Two remain on
the existing screen: documents and student feedback.

- A discount is described in words: what it takes off ("10% off", "$20.00 off", "Fee set to $99.00"), when it
  applies ("Until 14 days before the class starts") and who can use it. The service sends a percentage as a
  fraction and a window as either a date or a count of days from the start of each class.
- Products and memberships share one page. A membership also says how long it lasts.
- A submission is "Marked", "Submitted, waiting to be marked" or "Not submitted".
- A certificate that is not a full qualification is titled "Statement of attainment towards ...". Revoked
  outranks printed, which outranks awarded. The service sends the student's date of birth with a certificate;
  this client does not read or show it. A test enforces that.
- Tutor pay shows a total worked out from its lines, to the cent.

Sample records were added to the Gippsland demo on 5 December 2026 so these pages could be checked against real
answers. They are listed in `docs/demo-sample-records.md`.

## 21. A design sweep of what is built

Every screen was photographed from the clickable preview at desktop and phone widths and read for what gets in
the way. Changes made:

- On a phone the menu folds behind a "Menu" button. Before, all nine areas sat above every page and the page
  itself began two screens down.
- The tabs in the band stay on one row and scroll sideways. Before, an area with many lists stacked them into
  two to four rows.
- A list inside a record leaves out a column that only repeats what the page already says: the student's name
  on a student's page, the class and course on a class's page. The page tells the list what it has already said;
  nothing is guessed from the data.
- A list inside a record grows with its rows. Before, it scrolled inside its card and nine enrolments showed as six.
- Cards in a row share a height. A date and its time no longer break mid-way ("6:00" on one line, "pm" on the next).
- A record that does not exist offers the way back to its list. "Try again" is kept for a record that failed to load.
- Links in plain lists look like links in tables.
- When the server answers any request as signed out, the client says "Your session has ended" at once. Before,
  it kept showing a screen that looked live.
- The preview can open on a chosen screen: `preview.html?at=/list/classes`.

Left for a decision rather than changed:

- Today is a directory of areas and lists, not a view of the day. Decision 22 changes that.
- On a phone, a list's filters come before its results.
- A wide list is cut at the right edge with nothing to say there is more.

## 22. Today shows the day

Today asks six questions of the live records and answers each with a count and the first five records:
classes on today, classes starting in the next two weeks, applications waiting, submissions waiting to be marked,
invoices overdue and open leads. Each class also says how full it is and is flagged when it is below its minimum.

- Every question is one request to a list service the client already uses, with a filter written the way the
  existing client's own built-in filters are written. Nothing new is asked of the server.
- A person who cannot open a list is not shown its card, and the server is not asked on their behalf.
- A card that fails says so and leaves the others alone.
- The nine areas stay one step away as a strip under the cards. The long directory of lists moved out; All areas
  already holds it.

All six filters were sent to Gippsland on 5 December 2026, read only, and each was accepted.

## 23. Knowing where you are when records cross areas

A room belongs to Delivery and its classes to Programs. Opening a class from a room changed the colour, the
number and the tabs at once, and nothing said how you got there.

- A list of classes inside another record (a room, a site, a course) can unfold a class under its row: places,
  dates, fee, delivery and where it stands. The page you are on does not change.
- When a link inside a record is followed, the next page says "You came here from Kitchen 2" with the way back.
  It is said only for links followed inside a record, never for a record opened from its own list, and only an
  address inside this client is offered as the way back.
- The fold-out is built so other record types can be given one. Only classes have one so far.

## 24. The next layer of outcomes and certificates, read only

- An outcome now shows its unit as a link, where each reported date comes from (worked out from the class, or
  set by hand) beside the training plan and class dates, hours attended, assessment progress next to attendance,
  any funding identifiers that are set, and the certificates it is on.
- A certificate now lists its units from the outcomes themselves, each of which unfolds in place; shows the
  suburb printed on it; says whether it has a public verification page and links to it; and lists the student's
  other certificates. Only a web address is ever offered as the verification link.
- Outcomes unfold in place wherever they are listed inside another record (a certificate, an enrolment, a unit).
  Certificates unfold in place on an outcome.
- The trail now names the kind of record: "You came here from Ravi Patel (certificate)".
- A fact whose date is not set says "Not set" rather than nothing.

The searches these lists use were sent to Gippsland on 5 December 2026, read only, and accepted.

## 25. The first change to a training record: an outcome's result

Peter approved this on 5 December 2026: read-only depth first, then actions, one at a time, against the demo.

- On an outcome, "Change the result" opens a small form: the new result, Save result, Cancel. Nothing is sent
  until Save result is pressed. The same result cannot be saved again.
- The service takes a whole outcome, not a single field. So the outcome is read afresh at the moment of saving
  and sent back exactly as it came, with only the result changed. Fields this client does not read go back
  untouched, and nothing held on screen from an earlier read can overwrite a newer value. A test enforces both.
- The results offered are the server's own list, in its words.
- An outcome on a certificate carries a warning: changing the result does not change a certificate already
  printed. The server itself allows the change.
- A refusal is said in plain words with the server's reason, and the screen keeps the old result. The server
  decides who may change an outcome; the client does not guess.

Checked on Gippsland on 5 December 2026 against sample outcome 42: the result was changed and changed back, and
the only other field that differed afterwards was the time it was last modified. A result the server does not
know was refused with a reason and changed nothing.

Not yet built at that point: creating, issuing and revoking a certificate. Decision 26 covers revoking.

## 26. Revoking a certificate

The second change to a training record, and the first that cannot be undone from this client.

- "Revoke this certificate" opens a form that says, before anything is sent, what will happen: the certificate
  is marked revoked from today, its verification page stops confirming it, and the reason, the date and the
  person's sign-in are added to the staff notes. That is exactly what the server does.
- A written reason is required. The button that sends it is worded and coloured differently from every other
  button in the client.
- One certificate is revoked at a time. The service accepts several; this client never sends more than one.
- After revoking, the certificate is read back from the server so the page shows what was recorded.
- A certificate already revoked offers nothing to revoke.

Checked on Gippsland on 5 December 2026 against sample certificate 2: an empty reason was refused and changed
nothing; a reason revoked it and was written to the staff notes; a second attempt was refused. Sample
certificate 2 is now revoked on the demo and stays that way as an example.

## 27. Reference screens, and what is left

Ten functions that are not lists of records are now screens here, read only: holidays, payment types, tax types,
concession types, funding contracts, contact relation types, sellable item relation types, custom fields, data
collection forms and data collection rules. One page draws all ten from a short definition each, the way one page
draws every list. They appear in their area, in its tabs and in search, marked "New screen".

- Each is one read of a service the existing client already uses. Yes and No are written as words, a tax rate as
  a percentage, and an account as a link to its record.
- A table that cannot be loaded says so. It is never shown as empty.
- The audit log is now a list like the others.

All ten services were read on Gippsland on 5 December 2026.

What still opens the existing screen, and why it is not a quick job:

| Function | What it is |
|---|---|
| Checkout (Quick Enrol) | The enrolment and payment flow. Takes money. The largest single piece of work left. |
| Deposit banking, Process payment plans, Finalise period | Finance operations that change the books. |
| Export AVETMISS 8 | A reporting run with its own validation. |
| Security, Preferences | Users, roles, sign-in rules and college-wide settings. |
| Automation | The hub screen: running a script and editing scripts and templates. Its catalogues are here (decision 30). |
| Change my password, Website setup, Documentation, Release notes, Send support request | Stay where they are: sign-in is the server's, and the rest are other websites. |

## 28. The timetable, and four more reference screens

- The timetable is a screen here, read only: two weeks of sessions across every class, by day, with today
  marked, each class one link away, and "Earlier", "From today" and "Later" to move a fortnight at a time. It asks
  the server twice, as the existing timetable does: which sessions fall in the two weeks, then their detail by id.
  Times are shown in the reader's own time zone, and the page says so.
- Tags, checklists, subjects and tutor pay rates join the reference screens. Subjects and tutor pay rates take
  more than one read, so a reference definition can now carry its own way of loading.
- A session with no room or no tutor says so.

Read on Gippsland on 5 December 2026: the timetable search and detail, the tag list, the subjects lookup and the
tutor roles.

Not done: the existing timetable's calendar view, its filters, and dragging a session to another time.

## 29. Student feedback and documents: every record type now has a page

- A piece of feedback shows its scores in words ("9 out of 10"), bands the recommendation score the usual way
  (9 or 10 would recommend, 7 or 8 neutral, 6 or less would not), says where it stands as a testimonial, and
  shows the class it is about, unfolded in place.
- A document says who can see it, and flags one the public or anyone with a link can see. It links the records
  it is attached to where this client has a page for that kind, lists its versions, and opens the current file
  from its own address. The service also sends each file as data and a thumbnail; this client reads neither, and
  a test enforces that.
- The audit log is the one list whose single entry still opens the existing screen.

These two pages are built from the server's own definitions. The demo has no feedback and no documents, and
neither can be added from the admin side without a student filling in a form or a file being uploaded, so they
have not been checked against a live record.

## 30. Automation, read only

Scripts, message templates, export templates, import templates, PDF reports, report backgrounds and integrations
are reference screens here. That makes twenty-one, and sixty-seven of seventy-nine functions in this client.

- The five catalogues are asked for exactly as the existing client asks: a plain list of what is installed or
  available, leaving out what the college has hidden. Each row says its status and whether it is supplied with
  onCourse or is the college's own.
- A script's code and a template's wording are not shown. They are edited in the existing screen.
- Integrations hold the keys and passwords of other systems. The service sends those settings with each
  integration; this client keeps the name and the kind and drops the rest before anything is drawn. A test
  enforces that nothing else reaches the page.
- The Automation hub itself still opens the existing screen. Running a script, and editing anything, stay there.

Read on Gippsland on 5 December 2026: all five catalogues, the report backgrounds, and the integrations service
(the demo has none connected).

## 31. Pricing an enrolment: Checkout, stage A

The plan for Checkout is in `docs/checkout-map.md`. This is its first stage: a quote. It reads only.

- "Price an enrolment" takes people and classes and shows what the server would charge, line by line, or the
  server's own reasons if an enrolment would be refused (class full, already enrolled).
- The price comes from the checkout's own check-and-price step (`/checkout/updateModel`). That step builds the
  enrolments and invoice in memory and saves nothing. It is the only checkout service this client calls, and a
  test enforces that. It is a POST, which is how the server defines it.
- The cart sent pays nothing, sends no invoice and no confirmation, and names no discount.
- There is no way to enrol from the screen. It says nothing was saved and links to the existing Checkout.
- It is reached from the Enrolments area and from a class ("Price an enrolment in this class"). The Checkout
  function itself still opens the existing screen, because staff need to be able to enrol.

Not in this stage: discounts, promotional codes, vouchers, funding, products and memberships. The price shown is
the full fee, and the screen says so. The server answers with an error (500) if a cart names a discount that is
not on offer for the class, so discounts will be added only from what the server's discount lookup offers.

Checked on Gippsland on 6 December 2026 through the same services: a class was priced at $150.00 for a sample
student; a full class and an existing enrolment were each refused with a sentence; the number of enrolments and
invoices on the demo was the same before and after.

## 32. Discounts in the quote

- For each person and class, the quote asks the checkout's discount lookup what is on offer, applies the first
  offer, and shows what it takes off. A line with offers has a choice of them and "No discount".
- A cart only ever names a discount that the lookup offered for that person and class. A test enforces it,
  because the server answers with an error (500) otherwise.
- The lookup and the pricing step are the only checkout services called; neither saves.
- The existing Checkout picks the best discount for the student. This quote takes the first one offered, which
  can differ when several apply. Not applied yet: promotional codes, vouchers, funding, products and memberships.

Checked on Gippsland on 6 December 2026: with the sample discount "Early bird 10%" attached to class 73 (TTM-1),
the lookup offered it, and the class priced at $135.00 with it and $150.00 without. To make that test possible
the sample discount was attached to that class and its "28 days before the class" limit was removed; both
changes are to the sample discount only and are listed in `docs/demo-sample-records.md`.

## 33. Every list opens its records here; two leftovers from the design sweep

- An audit entry has a page: who changed which record and when, in words, with a link to the record where this
  client has a page for that kind. With it, no list opens the existing screen for a single record.
- On a phone a list's filters fold behind a button that says how many are on, so the records come first.
- A table wider than its space shows a soft shadow at the edge that has more to scroll to.

## Open questions

- Can the deployment route `/next/` to a second service for one instance only?
- Can the outcome of a cancel, transfer or refund be previewed without committing it?
- Answered on Gippsland, 4 December. `GET /a/v1/login` answers 200 for anyone and carries only first and last name; it is exempt from the server's sign-in check (any path containing `login` is). Sign-in is therefore decided by the protected permission path, which answers 401 with no session. The session is shared between the existing client and `/next/` on the same address. Routing `/next` beside the existing client works as designed.
- After signing in on the existing page, the person lands in the existing client and must return to `/next/` themselves. A return address needs the existing sign-in page to support one.
- Permissions for functions with no record type behind them (preferences, automation, security) are not yet checked.
- Licence for this repository. The existing repository is AGPL-3.0; its client files carry an all-rights-reserved header.

## 34. The front desk: the client's first save of an enrolment

Built because measured use says it is the job. Over six weeks one community college keyed nine in ten of its
enrolments at the counter, 13 to 15 on a working day; a second, website-led college still keyed five a day.
(Counts only were taken, read-only, on the owner's word; no record was copied.)

- A screen of its own at `/desk`, one column, larger type and targets, with its own entry in the menu. The
  quote stays a quote.
- It records a payment already taken at the desk, or leaves the invoice owing. It never takes a card: a card
  processed by onCourse needs the gateway's form and a developer's review (checkout map, stage C). The payment
  types offered are the college's own, in use, and not a card; the system's kinds are never offered.
- The whole amount or nothing. Part payments, existing credit, vouchers and codes stay on the existing screen.
- Nothing is sent until the person has read what will be created and emailed, and confirmed. The emails are
  ticked by default, as the existing Checkout sends them, and can be unticked.
- Three outcomes are kept apart: saved; refused, which says nothing was saved and why; and unknown, when no
  answer came. Unknown does not offer Confirm again, because a second save could enrol and charge twice. It
  sends the person to the record to look.
- After a save, "Next person" clears the screen.

Still to settle: whether card at the desk goes through onCourse at the colleges this is for (their records
suggest it does); a reduced menu for someone whose role is only the desk; adding a new contact from here.

## 35. A front-line role opens on the front desk

onCourse's roles can already grant enrolling without the ledger: the Gippsland demo's "Enrolment Officer" role
holds Enrolment at create and has no accounts, transactions, banking or reports. Nothing on the server changes.

- The client asks the server one more question when it opens: may this person save a checkout?
- A role that may enrol and may not list the accounts is treated as front-line. It opens on the front desk and
  gets a short menu: Front desk, Today, then Contacts, Classes and Enrolments where its role allows them, then
  All areas. Any other role opens on Today with the full menu, and Front desk one entry down.
- A role that may not enrol has no Front desk entry, and the screen itself says why if it is opened.
- "May not list the accounts" is a stand-in for "not a manager or finance role". It is a rule about the menu
  only. If a college's front-line roles do see the accounts, the rule to change is `deskFirst` in the session.

The limit: this shapes what is offered, not what is allowed. The server lets every signed-in user view contacts,
classes, courses, sites, rooms and products whatever their role, so a front-line login can still open any
person's record. Making the desk safe for casual staff or volunteers needs the server to be able to withhold
or narrow contact viewing, which is a question for a developer.

Not yet seen with a real restricted login: both logins used so far on the demo have full access.

## 36. Users: see who can sign in, and add one

Setup has a Users screen at `/users`. It lists the people who can sign in, with role, last sign-in and whether
they are turned off, and it adds a new user. It is the first screen here that changes who has access, so it is
kept narrow.

- Adding sends first name, last name, email, role and the site the person banks to. onCourse emails the
  invitation and the person sets their own password. No password is read, shown or sent by this client.
- A user added here is never an administrator. That flag, changing a role, turning a user off, resetting a
  password, two-step sign-in and the roles themselves stay on the existing Security screen, which is linked.
- No sign-in name is sent. The existing screen does not send one either; people sign in with their email.
- As on the front desk: the details are read back before anything is sent, a refusal says nothing was saved
  and why, and a lost answer says the outcome is not known and offers no second confirm.
- A role without the right to manage users gets a plain message. The server decides; the client asks nothing first.

## 37. Today leads with the work done most days

Six weeks of two colleges' own records (counts only) showed what office staff do daily: enrolments and payments
taken at the desk or by phone, looking people up, and at the web-heavy college, enrolments that fail. Today now
opens with that work for every role, not only the front-line one.

- Common tasks sit above the cards: find a person, enrol someone, price an enrolment, today's timetable, check
  a payment, find an invoice. A task is left out when the role cannot do it.
- Three cards were added: enrolments taken today, payments received today, and enrolments that failed in the
  last week. They use the list service and the existing client's own filter language.
- `createdOn >= today` on enrolments and payments follows the form of filters the existing client uses on other
  dates, but had not been run against a live server when this was written. A filter the server refuses shows
  as "This could not be loaded" on that card only.
- The order of tasks is a judgement from two colleges. It is one list, `TASKS` in `todayRules.ts`.

## 38. The timetable is for running the day

A review of the timetable page found it listed sessions without helping anyone act on them.

- Every day uses the same columns, and the headings are shown once. They stay in each table for screen readers.
- Each row says how full its class is, with the same notes as Today (full, under the minimum, over the maximum).
- A session of today is placed against the clock: on now, starts in, finished.
- A session that has started says whether its roll is marked, from the class's attendance lines. Marking the
  roll itself is still done in the existing screens; this client does not write attendance yet.
- A missing room or tutor is marked for attention on the row and counted at the top of the page.
- The menu now shows the area for screens that are not lists (timetable, users, front desk, pricing).

The cost: one request per class in view for its places, and one per class with a started session for its marks,
six at a time, after the timetable is on screen. Filters by site, room and tutor, a date jump and a week grid
are not built; they should be designed against a busy college's volumes.

## 39. The new client has its own sign-in, for the everyday path only

A signed-out person now sees a sign-in page in this client, in place of a link to the existing one. It posts to
the existing sign-in service; nothing on the server changes.

- Handled here: email and password, the six-digit code from an authenticator app, taking over from another
  session, accepting the licence agreement, and carrying on without two-step sign-in when it is only offered.
- Handed to the existing sign-in page, with the reason: a forced, expired or weak password, and two-step
  sign-in that must be set up. Single sign-on (Okta) also stays there. This client never sends a new password
  or a two-step secret.
- The password goes to the sign-in service and nowhere else. It is held in memory only while a sign-in is under
  way; it is cleared on success, on refusal and on hand-off; it is never put in storage, an address or a log.
  A test holds this.
- Only an explicit success from the server counts as signed in. Any answer that is not understood is shown as
  "could not be reached".
- Nothing is done on the person's behalf: another session is signed out, the licence accepted, and two-step
  sign-in skipped only when they choose it.
- The menu has Sign out, which ends the session on the server.

Before a college uses this: a developer should read `src/session/signIn.ts` and `SignInPage.tsx`. It has been
built against tests of the service's documented answers, not yet against a live sign-in.

## 40. Today reads as a day, not a wall of cards

Today had grown to nine equal cards under the common tasks, each the same size whether it held nothing or
seventy records, with the area tiles repeated beneath. A design review found no order of importance in it.

- A sentence under the date sums the day up from what has been counted: how many sessions are on, and how many
  things need attention. It says only what it has been told; a count still loading is left out.
- Finding a person and the common tasks stay first. The find box is the largest control on the page.
- Enrolments and payments taken today are two plain figures, each a link to its list.
- "On today" shows today's sessions in the timetable's own rows: on now, how full, where, roll status.
- "Needs attention" is one list, a row each, the count in its area's colour. Anything with nothing waiting is
  folded into one quiet line beneath, so the list is only what needs someone.
- "Coming up" keeps the classes starting in two weeks, with how full each is.
- The area tiles are gone from Today. The menu already carries the nine areas on every page.
- The session rows are one shared component, used by Today and the timetable.

## 41. Marking a roll

A session's roll can be marked in this client, at `/roll/<class>/<session>`. It is reached from "Mark the roll"
beside a session on Today and the timetable, and from each session on a class page.

- It saves through the existing attendance service: each changed line, whole, by its own id. Lines that did
  not change are not sent.
- Three marks are set here: here, absent, absent with a reason. A reason is required for the last, as the
  server requires, and is asked for before anything is sent.
- A part attendance needs exact times and stays on the existing screen. One already recorded is left alone
  unless a mark is chosen to replace it.
- There is no confirm step: a mark is easy to correct and a roll is marked with people waiting. The result is
  always stated, and a refusal and a lost answer are told apart, as elsewhere.
- Marking the rest of a class as here touches only lines that are still unmarked.

## 42. Notes on a person

A contact's page shows the notes staff have written, newest first, and a box to add one.

- Adding saves through the existing note service. That service can answer "done" when it has failed and only
  logged the fault, so its answer is not trusted: the notes are read again and the new one looked for. If it
  is not there, the page says so and keeps the text.
- Changing or deleting a note needs a special right and stays on the existing screen.
- The component takes any record type the note service accepts. It is on contacts first because that is
  where the two colleges' staff write them.

## 43. Adding a person

A person who is not in onCourse yet can be added at `/people/new`, reached from the People area and from the
front desk when the person is not found.

- Only a name is required. Email, mobile, date of birth and address are taken if given.
- Before anything is saved it looks for people with the same email, or the same first and last name, and shows
  them. The person is added only once the user has read that and said none of them is the same. At the
  web-heavy college, staff merged about two hundred duplicates in six weeks; it is cheaper to avoid one.
  If the look-up itself fails, the page says the check was not made and still lets the person be added.
- What is sent is the existing client's own starting record for a new contact and, when ticked, a new
  student: every equity and funding field at "not stated". Nothing is stated about the person that was not typed.
- After adding, the page offers their record and, for a student, the front desk with them already chosen.
- Changing an existing person's details is not built yet. That save replaces the whole record (tags, documents,
  concessions, the unique student identifier and more), so it must send every field back untouched. It waits
  on one check against the demo: read a record, save it unchanged, read it again and compare.

## 44. Rolling classes into a new period: the preview half

onCourse can already duplicate classes: any number at once, shifted by a number of days, with tutors, rooms,
fees, discounts and the rest optionally copied. A college still re-keys its year by hand, which points at the
work around the copy and not the copy itself: one shift for a whole selection, no awareness of holidays, no
check for clashes, and nothing that treats a term's classes as one piece of work.

`/rollover`, under Programs, is the reading half of an answer. It creates nothing.

- Choose the period the classes ran in. Each class is shown with how it went; cancelled ones start unticked.
- Give the first day of the new period. Everything moves by the nearest whole number of weeks, so each class
  keeps its weekday and its place in the term.
- The preview reads each chosen class's sessions, the holidays (repeating ones written out) and the timetable
  at the new dates, and lists what would need fixing: a session while the college is closed, a room already
  in use, a tutor already teaching, whether by an existing class or another in the same run.
- If the holidays or the timetable cannot be read, the page says which check was not made.
- It is shown only to a role that may duplicate classes.

Not built: creating the classes from the preview. That would call the existing duplicate service once per
run. Moving a session off a holiday, or raising a fee per class, needs the class timetable save, which this
client does not have yet. What a college actually needs here should be confirmed with one before the save
half is built.

## 45. A view for each job

A row across the top of every page offers a view for a job: Everything, Front desk, Programs, Training,
Finance. Choosing one changes, at once, the tasks on Today and their order, which areas the menu lists, and
what Today counts and watches.

- A view changes what is shown. It does not change what a role may do: the server decides that. The bar says
  so, and "All areas" stays in the menu in every view.
- A task the role cannot do is still left out, whatever the view.
- The five views are a first set, drawn from what two colleges' records show office staff doing. They are one
  list, `VIEWS` in `src/views/views.ts`, meant to be corrected by the people who do the work.
- The choice is remembered in the browser, per person per device. Nothing is stored on the server.
- A front-line role that already lands on Front desk is not offered the row.
- Later, a view could be chosen for a person from their role, so nobody has to pick. That needs a decision on
  which onCourse role maps to which view at each college.

