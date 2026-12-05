import { apiRequest } from '../api/http';
import { buildSearch } from '../lists/rules';

export interface QuotePerson { id: number; name: string; email: string | null }
export interface QuoteClass { id: number; name: string; code: string; starts: string | null; fee: number | null; placesLeft: number | null }
export interface QuoteLine { contactId: number; classId: number; fee: number; discount: number; tax: number; total: number }
export interface Quote { lines: QuoteLine[]; total: number }

interface PlainAnswer { rows: { id: string; values: (string | null)[] }[] }
const plain = (entity: string, columns: string, search: string, signal?: AbortSignal) =>
  apiRequest<PlainAnswer>(`/list/plain?entity=${entity}&columns=${columns}&search=${encodeURIComponent(search)}&pageSize=8`, { signal });
const number = (value: string | null | undefined): number | null => value === null || value === undefined || value === '' || Number.isNaN(Number(value)) ? null : Number(value);

const PERSON_COLUMNS = 'firstName,lastName,email';
const toPerson = (row: PlainAnswer['rows'][number]): QuotePerson => ({ id: Number(row.id), name: [row.values[0], row.values[1]].filter(Boolean).join(' ') || 'No name', email: row.values[2] ?? null });
const CLASS_COLUMNS = 'course.name,uniqueCode,startDateTime,feeIncGst,placesLeft';
const toClass = (row: PlainAnswer['rows'][number]): QuoteClass => ({ id: Number(row.id), name: row.values[0] ?? 'Class', code: row.values[1] ?? '', starts: row.values[2] ?? null, fee: number(row.values[3]), placesLeft: number(row.values[4]) });

/** People matching what was typed, by name or email. What was typed is quoted, so it can only ever be searched for. */
export const findPeople = async (typed: string, signal?: AbortSignal): Promise<QuotePerson[]> => {
  const search = buildSearch(typed, ['firstName', 'lastName', 'email']);
  return search ? (await plain('Contact', PERSON_COLUMNS, `(${search}) and isCompany is false`, signal)).rows.map(toPerson) : [];
};

/** Classes that can still be enrolled in: not cancelled and not yet finished. */
export const findClasses = async (typed: string, signal?: AbortSignal): Promise<QuoteClass[]> => {
  const search = buildSearch(typed, ['course.name', 'course.code', 'code']);
  return search ? (await plain('CourseClass', CLASS_COLUMNS, `(${search}) and isCancelled is false and endDateTime >= today`, signal)).rows.map(toClass) : [];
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
 * priced for every class. No discount is named: the server refuses a discount that is not on offer for the class.
 */
export const quoteModel = (people: readonly number[], classes: readonly number[]) => ({
  payerId: people[0] ?? null, paymentMethodId: null, payNow: 0, paymentDate: null,
  contactNodes: people.map(contactId => ({
    contactId,
    enrolments: classes.map(classId => ({ classId, appliedDiscountId: null, totalOverride: null, appliedVoucherId: null, studyReason: null })),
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
export const priceQuote = async (people: readonly number[], classes: readonly number[], signal?: AbortSignal): Promise<Quote> => {
  const answer = await apiRequest<{ invoice: { amountOwing: number | null; invoiceLines: PricedLine[] | null } | null }>('/checkout/updateModel', { method: 'POST', body: quoteModel(people, classes), signal });
  const lines = (answer.invoice?.invoiceLines ?? []).filter(line => line.contactId !== null && line.enrolment).map(line => ({
    contactId: line.contactId as number, classId: (line.enrolment as { classId: number }).classId,
    fee: line.priceEachExTax ?? 0, discount: line.discountEachExTax ?? 0, tax: line.taxEach ?? 0, total: line.finalPriceToPayIncTax ?? 0
  }));
  return { lines, total: answer.invoice?.amountOwing ?? lines.reduce((sum, line) => sum + line.total, 0) };
};
