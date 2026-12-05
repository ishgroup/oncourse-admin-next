import type { ApplicationRecord, BankingRecord, ContactMoney, ContactRecord, CourseRecord, InvoiceLine, InvoiceRecord, OutcomeRecord, PaymentInRecord, SiteRecord } from '../api/records';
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

/**
 * Where an application stands. A new one is waiting on the college, so it asks for attention; an offer is waiting
 * on the student.
 */
export const applicationStanding = ({ status }: Pick<ApplicationRecord, 'status'>): Standing => {
  if (status === 'New' || status === 'In progress') return { label: status === 'New' ? 'New, waiting for review' : status, tone: 'attention' };
  if (status === 'Accepted') return { label: 'Accepted', tone: 'success' };
  if (status === 'Offered') return { label: 'Offered, waiting for the student', tone: 'neutral' };
  return { label: status, tone: 'neutral' };
};

/** Where a payment stands. Only "Success" means the money arrived. */
export const paymentStanding = ({ status }: Pick<PaymentInRecord, 'status'>): Standing => {
  if (status === 'Success') return { label: 'Received', tone: 'success' };
  if (/fail|declin|reject/i.test(status)) return { label: status, tone: 'attention' };
  return { label: status, tone: 'neutral' };
};

/** How much of a payment went to invoices, and how much is left over. */
export const paymentSplit = ({ amount, invoices }: Pick<PaymentInRecord, 'amount' | 'invoices'>): { applied: number; left: number } => {
  const applied = Math.round(invoices.reduce((sum, invoice) => sum + (invoice.amount ?? 0), 0) * 100) / 100;
  return { applied, left: Math.round(((amount ?? 0) - applied) * 100) / 100 };
};

/** What kind of place a site is. */
export const siteKinds = (site: Pick<SiteRecord, 'isVirtual' | 'isAdministrationCentre' | 'isShownOnWeb'>): Standing[] => [
  { label: site.isVirtual ? 'Online' : 'In person', tone: 'neutral' },
  ...(site.isAdministrationCentre ? [{ label: 'Administration centre', tone: 'neutral' as const }] : []),
  { label: site.isShownOnWeb ? 'Shown on the website' : 'Not on the website', tone: site.isShownOnWeb ? 'success' as const : 'neutral' as const }
];

/** The seats across a site's rooms. Rooms with no number recorded count as none. */
export const siteSeats = ({ rooms }: Pick<SiteRecord, 'rooms'>): number =>
  rooms.reduce((sum, room) => sum + (room.seatedCapacity ?? 0), 0);

/** Where an outcome stands. "Not set" means nobody has marked it, which is not a failure. */
export const outcomeStanding = ({ status }: Pick<OutcomeRecord, 'status'>): Standing => {
  const text = status ?? 'Not set';
  if (/^not set$/i.test(text)) return { label: 'Not marked yet', tone: 'neutral' };
  if (/not yet competent|not achieved|fail|did not start|not completed/i.test(text)) return { label: text, tone: 'attention' };
  if (/competen|pass|satisfactor|achieved|granted/i.test(text)) return { label: text, tone: 'success' };
  return { label: text, tone: 'neutral' };
};

/** What an outcome is for: a unit by its code and title, or the class as a whole. */
export const outcomeTitle = ({ moduleCode, moduleName }: Pick<OutcomeRecord, 'moduleCode' | 'moduleName'>): string =>
  [moduleCode, moduleName].filter(Boolean).join(' ') || 'Outcome for the whole class';

/** A banking deposit's total, and how much of it has been checked against the bank. */
export const bankingTotals = ({ payments }: Pick<BankingRecord, 'payments'>): { total: number; reconciled: number; count: number } => {
  const sum = (items: typeof payments) => Math.round(items.reduce((total, payment) => total + (payment.amount ?? 0), 0) * 100) / 100;
  return { total: sum(payments), reconciled: sum(payments.filter(payment => payment.reconciled)), count: payments.length };
};

/** An account type as a word: the service sends it in lower case. */
export const accountKind = (type: string | null): string => {
  const text = (type ?? '').trim();
  return text ? text.charAt(0).toUpperCase() + text.slice(1).toLowerCase() : 'Account';
};
