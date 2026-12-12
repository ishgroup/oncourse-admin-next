import { apiRequest } from '../api/http';
import { buildSearch } from '../lists/rules';
import { payAmounts, personSearch, type DeskPerson, type DeskVoucher } from './deskRules';

export interface QuotePerson { id: number; name: string; email: string | null }
export interface QuoteClass { id: number; name: string; code: string; starts: string | null; fee: number | null; placesLeft: number | null; /** The class's course, for its waiting list. */ courseId: number | null; /** Whether that course keeps a waiting list. */ waitingList: boolean }
export interface QuoteLine { contactId: number; classId: number; fee: number; discount: number; tax: number; total: number }
export interface Quote { lines: QuoteLine[]; total: number }
export interface DiscountOffer { id: number; name: string }
/** Which discount is applied to each person's enrolment in each class, keyed by `lineKey`. Absent or null is none. */
export type AppliedDiscounts = Readonly<Record<string, number | null | undefined>>;
export const lineKey = (contactId: number, classId: number) => `${contactId}/${classId}`;

interface PlainAnswer { rows: { id: string; values: (string | null)[] }[] }
const plain = (entity: string, columns: string, search: string, signal?: AbortSignal) =>
  apiRequest<PlainAnswer>(`/list/plain?entity=${entity}&columns=${columns}&search=${encodeURIComponent(search)}&pageSize=8`, { signal });
const number = (value: string | null | undefined): number | null => value === null || value === undefined || value === '' || Number.isNaN(Number(value)) ? null : Number(value);

const PERSON_COLUMNS = 'firstName,lastName,email';
const toPerson = (row: PlainAnswer['rows'][number]): QuotePerson => ({ id: Number(row.id), name: [row.values[0], row.values[1]].filter(Boolean).join(' ') || 'No name', email: row.values[2] ?? null });
const CLASS_COLUMNS = 'course.name,uniqueCode,startDateTime,feeIncGst,placesLeft,course.id,course.allowWaitingLists';
const toClass = (row: PlainAnswer['rows'][number]): QuoteClass => ({ id: Number(row.id), name: row.values[0] ?? 'Class', code: row.values[1] ?? '', starts: row.values[2] ?? null, fee: number(row.values[3]), placesLeft: number(row.values[4]), courseId: number(row.values[5]), waitingList: row.values[6] === 'true' });

/** People matching what was typed, by name or email. What was typed is quoted, so it can only ever be searched for. */
export const findPeople = async (typed: string, signal?: AbortSignal): Promise<QuotePerson[]> => {
  const search = buildSearch(typed, ['firstName', 'lastName', 'email']);
  return search ? (await plain('Contact', PERSON_COLUMNS, `(${search}) and isCompany is false`, signal)).rows.map(toPerson) : [];
};

/**
 * People for the front desk's search: by name, email or mobile, with the contact details that tell two people of
 * one name apart. What was typed is quoted, so it can only ever be searched for.
 */
export const findDeskPeople = async (typed: string, signal?: AbortSignal): Promise<DeskPerson[]> => {
  const search = personSearch(typed);
  if (!search) return [];
  const rows = (await plain('Contact', 'firstName,lastName,email,mobilePhone', `(${search}) and isCompany is false`, signal)).rows;
  const people: DeskPerson[] = rows.map(row => ({ id: Number(row.id), name: [row.values[0], row.values[1]].filter(Boolean).join(' ') || 'No name', email: row.values[2] ?? null, mobile: row.values[3] ?? null }));
  if (people.length === 0) return people;
  // What each person found still owes, in one request. A label only: if the role may not see invoices, or the
  // request fails, the people are shown without it.
  try {
    const answer = await apiRequest<PlainAnswer>(`/list/plain?entity=Invoice&columns=contact.id,amountOwing&search=${encodeURIComponent(`contact.id in (${people.map(person => person.id).join(',')}) and amountOwing > 0`)}&pageSize=200`, { signal });
    const owing = new Map<number, number>();
    for (const row of answer.rows) { const id = number(row.values[0]); const amount = number(row.values[1]); if (id !== null && amount !== null) owing.set(id, (owing.get(id) ?? 0) + Math.round(amount * 100)); }
    return people.map(person => ({ ...person, owing: (owing.get(person.id) ?? 0) / 100 }));
  } catch {
    return people;
  }
};

/** Classes that can still be enrolled in: not cancelled and not yet finished. */
export const findClasses = async (typed: string, signal?: AbortSignal): Promise<QuoteClass[]> => {
  const search = buildSearch(typed, ['course.name', 'course.code', 'code']);
  return search ? (await plain('CourseClass', CLASS_COLUMNS, `(${search}) and isCancelled is false and endDateTime >= today`, signal)).rows.map(toClass) : [];
};

/** How many classes are suggested before anything is typed. */
export const SUGGESTED = 6;

/**
 * Classes to offer before anything is typed: the next ones to start that are open for enrolment and not full,
 * soonest first. Nothing typed goes into this question.
 */
export const suggestClasses = async (signal?: AbortSignal): Promise<QuoteClass[]> => {
  const search = 'isCancelled is false and isActive is true and startDateTime >= today';
  const answer = await apiRequest<PlainAnswer>(`/list/plain?entity=CourseClass&columns=${CLASS_COLUMNS}&search=${encodeURIComponent(search)}&pageSize=${SUGGESTED * 2}&sortings=startDateTime&ascending=true`, { signal });
  return answer.rows.map(toClass).filter(item => item.placesLeft === null || item.placesLeft > 0).slice(0, SUGGESTED);
};

const byId = async <T>(entity: string, columns: string, id: number, to: (row: PlainAnswer['rows'][number]) => T, signal?: AbortSignal): Promise<T | undefined> => {
  // Only the row that was asked for is taken, whatever else an answer holds.
  const row = (await plain(entity, columns, `id == ${id}`, signal)).rows.find(candidate => Number(candidate.id) === id);
  return row ? to(row) : undefined;
};
export const personById = (id: number, signal?: AbortSignal) => byId('Contact', PERSON_COLUMNS, id, toPerson, signal);
export const classById = (id: number, signal?: AbortSignal) => byId('CourseClass', CLASS_COLUMNS, id, toClass, signal);

interface PricedLine { contactId: number | null; priceEachExTax: number | null; discountEachExTax: number | null; taxEach: number | null; finalPriceToPayIncTax: number | null; enrolment: { classId: number } | null }

/**
 * The cart as the server's checkout expects it, with nothing to pay and nothing to send. Every person is
 * priced for every class. A discount is named only where one was chosen from what the server offered for that
 * person and class: the server fails on a discount that is not on offer.
 */
export const quoteModel = (people: readonly number[], classes: readonly number[], discounts: AppliedDiscounts = {}) => ({
  payerId: people[0] ?? null, paymentMethodId: null, payNow: 0, paymentDate: null,
  contactNodes: people.map(contactId => ({
    contactId,
    enrolments: classes.map(classId => ({ classId, appliedDiscountId: discounts[lineKey(contactId, classId)] ?? null, totalOverride: null, appliedVoucherId: null, studyReason: null })),
    memberships: [], vouchers: [], products: [], fundingInvoices: [], sendConfirmation: false
  })),
  sendInvoice: false, previousInvoices: {}, paymentPlans: [], redeemedVouchers: {}, allowAutoPay: false, payWithSavedCard: false,
  payForThisInvoice: 0, invoiceDueDate: null, invoicePublicNotes: null, invoiceCustomerReference: null
});

/**
 * Asks the server to price the cart. This is the checkout's own check-and-price step: it builds the enrolments
 * and the invoice in memory, answers with the invoice as it would be, and saves nothing. If any enrolment would
 * be refused, it answers with the reasons instead. It is the only checkout service this client calls.
 */
/** The discounts the server offers this person on this class, given the rest of the cart. Reads only. */
export const discountOffers = async (contactId: number, classId: number, classes: readonly number[], payerId: number, signal?: AbortSignal): Promise<DiscountOffer[]> => {
  const answer = await apiRequest<{ discount: { id: number | null; name: string | null } | null }[]>(`/checkout/discount?contactId=${contactId}&classId=${classId}&classIds=${classes.join(',')}&payerId=${payerId}`, { signal });
  return (Array.isArray(answer) ? answer : []).flatMap(offer => offer.discount && typeof offer.discount.id === 'number' ? [{ id: offer.discount.id, name: offer.discount.name ?? 'Discount' }] : []);
};

export const priceQuote = async (people: readonly number[], classes: readonly number[], discounts: AppliedDiscounts = {}, signal?: AbortSignal): Promise<Quote> => {
  const answer = await apiRequest<{ invoice: { amountOwing: number | null; invoiceLines: PricedLine[] | null } | null }>('/checkout/updateModel', { method: 'POST', body: quoteModel(people, classes, discounts), signal });
  const lines = (answer.invoice?.invoiceLines ?? []).filter(line => line.contactId !== null && line.enrolment).map(line => ({
    contactId: line.contactId as number, classId: (line.enrolment as { classId: number }).classId,
    fee: line.priceEachExTax ?? 0, discount: line.discountEachExTax ?? 0, tax: line.taxEach ?? 0, total: line.finalPriceToPayIncTax ?? 0
  }));
  return { lines, total: answer.invoice?.amountOwing ?? lines.reduce((sum, line) => sum + line.total, 0) };
};

/** A way of paying that staff can record here: taken at the desk already, by cash or on the college's own terminal. */
export interface DeskPayment { id: number; name: string; kind: string }

/**
 * The payments this screen may record are the college's own, in use, and not a card. A card processed by
 * onCourse goes through the payment gateway's own form and is not built here. The system's kinds (contra,
 * voucher, zero, reverse) come marked as the system's and without an id; a person never chooses them.
 */
export const deskPayments = async (signal?: AbortSignal): Promise<DeskPayment[]> => {
  const answer = await apiRequest<{ id: number | null; name: string | null; type: string | null; active: boolean | null; systemType: boolean | null }[]>('/preference/payment/type', { signal });
  return (Array.isArray(answer) ? answer : []).flatMap(type => typeof type.id === 'number' && type.active === true && type.systemType !== true && type.name && (type.type ?? '').toLowerCase() !== 'credit card' ? [{ id: type.id, name: type.name, kind: type.type ?? '' }] : []);
};

/**
 * How often each way of paying was used in the college's most recent payments, by its id. Only for putting the
 * most used first: if it cannot be read (a desk role may not list payments), the answer is empty and the
 * college's own order stands.
 */
export const recentPaymentUse = async (signal?: AbortSignal): Promise<Record<number, number>> => {
  try {
    const answer = await apiRequest<PlainAnswer>('/list/plain?entity=PaymentIn&columns=paymentMethod.id&pageSize=200&sortings=createdOn&ascending=false', { signal });
    const use: Record<number, number> = {};
    for (const row of answer.rows) { const id = number(row.values[0]); if (id !== null) use[id] = (use[id] ?? 0) + 1; }
    return use;
  } catch {
    return {};
  }
};

const VOUCHER_COLUMNS = 'product.name,code,expiryDate,redemptionValue,product.maxCoursesRedemption,redeemableBy.id,status';

/**
 * The gift voucher with this code, or undefined when there is none. The same look-up the existing checkout makes.
 * The code must already be tidy (tidyVoucherCode): it goes into the search as typed.
 */
export const findVoucher = async (code: string, signal?: AbortSignal): Promise<DeskVoucher | undefined> => {
  const answer = await apiRequest<PlainAnswer>(`/list/plain?entity=Voucher&columns=${VOUCHER_COLUMNS}&search=${encodeURIComponent(`code is "${code}"`)}&pageSize=2`, { signal });
  const row = answer.rows[0];
  if (!row) return undefined;
  return {
    id: Number(row.id), name: row.values[0] ?? 'Voucher', code: row.values[1] ?? code, expires: row.values[2] ?? null, remaining: number(row.values[3]) ?? 0,
    perCourse: number(row.values[4]) !== null, forContactId: number(row.values[5]), status: row.values[6] ?? ''
  };
};

export interface Saving { paymentId: number | null; /** The invoice total. */ amount: number; /** What each gift voucher pays, by voucher id. Empty when none is used. */ vouchers?: Record<number, number>; emailStudents: boolean; emailInvoice: boolean }
export interface Saved { invoiceId: number | null; invoiceNumber: number | null; owing: number; paymentId: number | null }

/**
 * The cart as it is saved: the same cart that was priced, now with how it is paid. Paying later sends no payment
 * method and nothing to pay now. Paying now always pays the whole invoice; part payments stay on the existing screen.
 * A gift voucher pays its part first and the chosen way of paying records the rest (payAmounts).
 */
export const saveModel = (people: readonly number[], classes: readonly number[], discounts: AppliedDiscounts, saving: Saving) => ({
  ...quoteModel(people, classes, discounts),
  contactNodes: quoteModel(people, classes, discounts).contactNodes.map(node => ({ ...node, sendConfirmation: saving.emailStudents })),
  sendInvoice: saving.emailInvoice,
  redeemedVouchers: saving.vouchers ?? {},
  ...payAmounts(saving.amount, Object.values(saving.vouchers ?? {}).reduce((sum, amount) => sum + Math.round(amount * 100), 0) / 100, saving.paymentId)
});

/**
 * Enrols the people in the classes and creates the invoice, with a payment if one was recorded. This saves.
 * It uses the checkout's service for payments that are not a card; the server refuses a card type sent here.
 */
export const saveEnrolment = async (people: readonly number[], classes: readonly number[], discounts: AppliedDiscounts, saving: Saving): Promise<Saved> => {
  const answer = await apiRequest<{ paymentId: number | null; invoice: { id: number | null; invoiceNumber: number | null; amountOwing: number | null } | null }>('/checkout/submitPayment', { method: 'POST', body: saveModel(people, classes, discounts, saving) });
  return { invoiceId: answer.invoice?.id ?? null, invoiceNumber: answer.invoice?.invoiceNumber ?? null, owing: answer.invoice?.amountOwing ?? 0, paymentId: answer.paymentId ?? null };
};
