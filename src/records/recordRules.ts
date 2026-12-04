import type { ContactMoney, ContactRecord, CourseRecord, InvoiceLine, InvoiceRecord } from '../api/records';
import type { Standing } from './classRules';

/** A contact's name as written on a record: a company by its name, a person by first then last name. */
export const contactName = ({ isCompany, firstName, lastName }: Pick<ContactRecord, 'isCompany' | 'firstName' | 'lastName'>): string =>
  (isCompany ? lastName ?? '' : [firstName, lastName].filter(Boolean).join(' ')).trim() || 'Unnamed contact';

/** What a contact is to the college. A contact can be more than one of these. */
export const contactKinds = (contact: Pick<ContactRecord, 'isCompany' | 'student' | 'tutor'>): Standing[] => {
  const kinds: Standing[] = [];
  if (contact.isCompany) kinds.push({ label: 'Company', tone: 'neutral' });
  if (contact.student) kinds.push({ label: 'Student', tone: 'neutral' });
  if (contact.tutor) kinds.push({ label: 'Tutor', tone: 'neutral' });
  return kinds;
};

/** A postal address on one line, leaving out the parts that are missing. */
export const addressLine = ({ street, suburb, state, postcode }: Pick<ContactRecord, 'street' | 'suburb' | 'state' | 'postcode'>): string =>
  [street, [suburb, state, postcode].filter(Boolean).join(' ')].filter(Boolean).join(', ');

/** What a contact owes in total, from the lines the service lists. Positive means they owe the college. */
export const totalOwing = (lines: readonly ContactMoney[]): number =>
  Math.round(lines.reduce((sum, line) => sum + (line.owing ?? 0), 0) * 100) / 100;

/** Where an invoice stands. Money owed to the customer (a credit) is not "unpaid". */
export const invoiceStanding = (invoice: Pick<InvoiceRecord, 'type' | 'amountOwing' | 'overdue'>): Standing => {
  if (invoice.type === 'Quote') return { label: 'Quote', tone: 'neutral' };
  const owing = invoice.amountOwing ?? 0;
  if (owing < 0) return { label: 'Credit owed to the customer', tone: 'neutral' };
  if (owing === 0) return { label: 'Paid', tone: 'success' };
  return (invoice.overdue ?? 0) > 0 ? { label: 'Overdue', tone: 'attention' } : { label: 'Unpaid', tone: 'attention' };
};

/** The number an invoice or quote is known by. */
export const invoiceTitle = ({ type, invoiceNumber, quoteNumber }: Pick<InvoiceRecord, 'type' | 'invoiceNumber' | 'quoteNumber'>): string =>
  type === 'Quote' ? `Quote ${quoteNumber ?? ''}`.trim() : `Invoice ${invoiceNumber ?? ''}`.trim();

/** What one invoice line comes to, including tax. The service's own figure is used when it gives one. */
export const lineTotal = (line: Pick<InvoiceLine, 'finalPriceToPayIncTax' | 'quantity' | 'priceEachExTax' | 'discountEachExTax' | 'taxEach'>): number => {
  if (line.finalPriceToPayIncTax !== null) return line.finalPriceToPayIncTax;
  const each = (line.priceEachExTax ?? 0) - (line.discountEachExTax ?? 0) + (line.taxEach ?? 0);
  return Math.round(each * (line.quantity ?? 1) * 100) / 100;
};

/** A course's classes by where they are in their life, leaving out the kinds it has none of. */
export const courseClassCounts = (course: CourseRecord): { label: string; count: number }[] => [
  { label: 'Current', count: course.currentClassesCount },
  { label: 'Future', count: course.futureClasseCount },
  { label: 'Self-paced', count: course.selfPacedclassesCount },
  { label: 'Hybrid', count: course.hybridClassesCount },
  { label: 'Unscheduled', count: course.unscheduledClasseCount },
  { label: 'Finished', count: course.passedClasseCount },
  { label: 'Cancelled', count: course.cancelledClassesCount }
].filter(item => item.count > 0);

export const courseStanding = (course: Pick<CourseRecord, 'status' | 'isVET' | 'isTraineeship'>): Standing[] => [
  { label: course.status, tone: /disabled/i.test(course.status) ? 'neutral' : 'success' },
  ...(course.isTraineeship ? [{ label: 'Traineeship', tone: 'neutral' as const }] : []),
  ...(course.isVET ? [{ label: 'VET', tone: 'neutral' as const }] : [])
];
