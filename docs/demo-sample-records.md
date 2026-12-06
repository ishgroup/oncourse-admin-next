# Sample records on the Gippsland demo

Added on 5 December 2026 through the server's own API, signed in as Peter Maniatis, at his request. They exist so
the demo has something to show for every record type. They are demo data only; nothing here was written to any
other instance.

| Record type | Ids | What was added |
|---|---|---|
| Faculties | 1 to 3 | Three faculties |
| Discounts | 1 to 3 | Early bird (10%), Concession ($20 off), Staff and family (25%, promotional code) |
| Products | 5, 6 | Two products (SKUs WBBAR, KITFA) |
| Memberships | 7, 8 | Two memberships (SKUs MEMALUM, MEMFRIEND) |
| Assessment tasks | 1 to 3 | PRAC01, TEST01, LOG01 |
| Class assessments | 1, 2 | Two tasks attached to class 79 (0417CSI-MET1) |
| Assessment submissions | 1 to 11 | Eight for the practical (five marked), three for the written test |
| Leads | 1 to 3 | For contacts 81, 83 and 84 |
| Prior learning | 1, 2 | For contacts 81 and 82; these created outcomes 41 to 43 |
| Certificates | 1, 2 | Two statements of attainment |
| Tutor pay | 1, 2 | For tutors 2 and 3 |

Known differences from what was asked for:

- Lead notes did not save.
- Tutor pay record 2 was sent as "Completed" with a quantity; the server saved it as "New" with a quantity of 1.
- A submissions update sent without the assessment id is answered with a server error (500) rather than a
  validation message. Nothing is saved when that happens.

- Certificate 2 was revoked on 5 December 2026 to check the revoke action, and is left revoked as an example.
- Discount 1 (Early bird 10%) was attached to class 73 (TTM-1) on 6 December 2026 and its limit of 28 days
  before the class was removed, so the quote's discounts could be checked.
- Contact 86 (Jade Tran) had her email changed on 6 December 2026 from an invented address to one of Peter's
  own mailboxes, so a portal password could be set and the new student site signed in to. Peter then enrolled
  her in the Diploma of Early Childhood Education and Care (class CH50121-1) through the existing Checkout.
- Jade Tran (contact 86) was enrolled in Temporary Traffic Management, class TTM-1, on 6 December 2026 to prove
  the front desk's save: enrolment 46, invoice 242 for $135.00 with the Early bird discount, and payment 54 of
  $135.00 recorded as cash. No emails were sent. Left in place as an example.
- User 6, "Demo Front Desk", was added on 7 December 2026 with the Enrolment Officer role and Peter's RedFig
  email, to see the client as a front-line role sees it. Not an administrator. Peter set its password himself.

Not added: student feedback and documents.
