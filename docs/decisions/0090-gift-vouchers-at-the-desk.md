# 90. Gift vouchers at the front desk

Date: 2026-12-12

## Decision

The front desk redeems gift vouchers that hold money. A code and Apply in the payment step read the voucher;
what it will pay is shown; nothing is taken from it until the enrolment is confirmed, when the server draws it
down in the same save as the enrolment.

## What was read first

Existing client (`ishgroup/oncourse`, `client-html/.../checkout`): `EpicCheckoutGetVoucherToRedeem.ts` (look-up
and its refusals), `CheckoutPaymentHeaderField.tsx` (`updateVouchersAppliedValue`), `utils/index.tsx`
(the model sent). Server: `CheckoutController.groovy` (`processRedeemedVouchers`, `processMoneyVoucher`,
`getRedeemedVoucherAndValidate`, `initPayment`, `updatePayment`).

## The rules, taken from that code

- **Look-up:** `Voucher` by `code is "…"`. Refused with the existing wording when there is no such code, or it is
  redeemed or expired. The server also refuses a voucher whose owner is not the payer; the desk says so first.
- **What a voucher pays:** as much as it holds, until nothing is left to pay; several pay in the order added
  (`applyVouchers`). Worked in cents.
- **What is sent** (`payAmounts`): `redeemedVouchers` is voucher id to amount. `payNow` is the money by the chosen
  way of paying, after vouchers. `payForThisInvoice` is the whole paid towards this invoice, vouchers included:
  the server subtracts the voucher part to find the money part and refuses if it does not equal `payNow`.
  When nothing is left to pay in money there is no payment method and `payNow` is 0.

## Deliberately not here

- **Vouchers for enrolments in particular courses** (a count of classes, not money). The existing client works out
  which enrolments they cover, by course and price, and marks each enrolment. The desk says to redeem those in
  Checkout in existing onCourse.
- **Previous invoices and credit.** The desk pays this invoice only, as before.
- Selling a voucher.

## Guard on the code

The code goes into a search string. Only letters, digits and dashes are accepted (`tidyVoucherCode`), so a code
can never be read as part of a search. Anything else is refused before any request.

## Proven, and not

Rules and screen: 27 tests, including the exact amounts sent for part, whole, and part with the rest owing.
**Not proven against a server.** The Gippsland demo has 30 active vouchers, all of the per-course kind, and no
open class with a fee, so no redemption could be tried, even check-only. Before this is called done, a voucher
holding money must be redeemed on the demo and the invoice, both payments and the voucher's remaining value read
back. A developer should review `payAmounts` against `CheckoutController.updatePayment`.
