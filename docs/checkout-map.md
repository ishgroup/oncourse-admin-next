# Checkout (Quick Enrol): map and plan

Written 5 December 2026 from the server's service definitions, the server code that answers them, and the
existing client. Nothing here has been built yet. This is the last large screen that still opens the existing
client, and the only one that takes money.

## What Checkout does

One screen where staff enrol people and take payment in a single step:

1. **Who.** Find or create a contact. Several contacts can share one checkout; one of them pays.
2. **What.** For each contact: classes to enrol in, products, memberships and vouchers to buy.
3. **Price.** Discounts and promotional codes apply; staff can override a fee. A voucher can be redeemed.
4. **Pay.** Now or later, in full or by a payment plan, by any payment type the college has set up, including a
   card through the college's payment gateway.
5. **Result.** Enrolments, an invoice, and a payment if one was taken. Confirmations are sent.

## The services behind it

All under `/a/v1/checkout`. The body of most is one "checkout model": the payer, the payment method, the amount
to pay now, and a node per contact listing what they are buying.

| Service | What the server does | Saves anything? |
|---|---|---|
| `GET discount` | Lists the discounts a contact could get on what is in the cart. | No |
| `GET saleRelations` | Lists what else is suggested or required with what is in the cart. | No |
| `POST updateModel` | Builds the checkout in memory, checks it, and answers with the invoice as it would be. Refuses with reasons if anything is wrong. | **No** |
| `POST submitPayment` | For payment types other than a card: saves the enrolments, the invoice and the payment, and fires the usual events (confirmations, scripts). | **Yes** |
| `POST createSession` | For a card: checks the checkout as if saving it, saves nothing, and opens a session with the payment gateway. Answers with the address of the gateway's own card form. | No |
| `GET status` | Asks the gateway whether the card session is complete and authorised. | No |
| `POST submitCCPayment` | After the gateway has authorised the card: saves the enrolments, invoice and payment. | **Yes** |
| `GET clientPreferences` | The public key the gateway's embedded form needs. | No |

Two facts shape the plan:

- **Pricing is a dry run.** `updateModel` gives the true price and every refusal the real thing would give,
  and saves nothing. A cart can be built and priced with no effect on the college's records.
- **The client never sees a card number.** A card is typed into the gateway's own form, served from the
  gateway's address. onCourse is told only whether the gateway authorised it.

## Plan, in three stages

Each stage is useful on its own and stops before the next kind of risk.

### Stage A: a quote. Reads only.

Choose who and what, see the discounts on offer, and see the price exactly as the server would charge it, with
any reason the enrolment would be refused (class full, already enrolled, and so on). Nothing is saved; there is
no "Enrol" button yet. This is where the design of the screen is settled.

Services used: contact and class search (already used by the lists), `discount`, `saleRelations`, `updateModel`.

### Stage B: enrol with a payment that is not a card. Writes.

Adds "Enrol": pay later, or record a payment by a non-card type (cash, cheque, EFTPOS taken on a separate
terminal). This creates enrolments, an invoice and possibly a payment, and sends confirmations. It is the
client's first change to enrolments and the ledger.

- Built and tried on the Gippsland demo only.
- The screen states what will be created and what will be sent before anything is sent.
- Peter walks each step before it is merged.

**Built 6 December 2026 as the front desk (`/desk`).** One column for the counter: who, which class, the price,
how they paid. It records a payment already taken (any of the college's own payment types that is in use and
is not a card) or leaves the invoice owing, always for the whole amount. The save is `submitPayment` with the
same cart that was priced. Nothing is sent until the person has read a plain list of what will be created and
emailed and pressed Confirm. A refusal says nothing was saved; an answer that never arrives says the outcome is
unknown and sends the person to the record to check, not to Confirm again. Proved on the Gippsland demo with one
cash enrolment. Not on it yet: card through onCourse, part payment, applying existing credit, adding a new
contact, vouchers and promotional codes.

### Stage C: card payments. Needs a developer.

Opens the gateway's card form and completes the checkout when the gateway authorises it. The client still never
handles a card number, but a mistake here can take money and enrol nobody, or the reverse. This stage should be
reviewed by a developer who knows the gateway before it is built, and tested against the gateway's test mode
with the gateway's own published test cards.

## Left on the existing screen for now

Payment plans, redeeming a voucher, funding invoices, paying with a saved card, paying off earlier invoices in
the same checkout, creating a contact inside checkout, and editing an enrolment's study reason or funding source.
Each can follow once the core is settled.

## Questions for Peter

1. Is Stage A worth having on its own? Staff could quote a price over the phone from it, and it settles the
   design without risk.
2. Which payment gateway does the Gippsland demo use, and is it in test mode? That decides how Stage C is tried.
3. Who reviews Stage C?
