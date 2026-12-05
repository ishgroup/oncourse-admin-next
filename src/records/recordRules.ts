import type { ApplicationRecord, DocumentRecord, SurveyRecord, BankingRecord, CertificateRecord, DiscountRecord, PayslipRecord, ProductRecord, SubmissionRecord, ContactMoney, ContactRecord, CourseRecord, InvoiceLine, InvoiceRecord, OutcomeRecord, PaymentInRecord, SiteRecord } from '../api/records';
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

/** What a discount takes off, in words: "10% off", "$20.00 off", or a set fee. */
export const discountAmount = ({ discountType, discountPercent, discountValue }: Pick<DiscountRecord, 'discountType' | 'discountPercent' | 'discountValue'>): string => {
  const dollars = new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD' }).format(discountValue ?? 0);
  if (discountType === 'Percent') return `${Math.round((discountPercent ?? 0) * 1000) / 10}% off`;
  if (discountType === 'Fee override') return `Fee set to ${dollars}`;
  return `${dollars} off`;
};

const offsetWords = (days: number, edge: 'from' | 'until'): string => {
  const count = Math.abs(days);
  const span = `${count} ${count === 1 ? 'day' : 'days'}`;
  if (days === 0) return `${edge} the day the class starts`;
  return `${edge} ${span} ${days < 0 ? 'before' : 'after'} the class starts`;
};

/** When a discount applies. A date is fixed; an offset counts days from the start of each class. */
export const discountWindow = (discount: Pick<DiscountRecord, 'validFrom' | 'validFromOffset' | 'validTo' | 'validToOffset'>): string => {
  const from = discount.validFrom ? `from ${discount.validFrom}` : discount.validFromOffset !== null ? offsetWords(discount.validFromOffset, 'from') : null;
  const until = discount.validTo ? `until ${discount.validTo}` : discount.validToOffset !== null ? offsetWords(discount.validToOffset, 'until') : null;
  const text = [from, until].filter(Boolean).join(', ');
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : 'Always';
};

/** Whether a product can be bought, and where. */
export const productStanding = ({ status }: Pick<ProductRecord, 'status'>): Standing => {
  if (/online/i.test(status ?? '')) return { label: 'Sold in the office and online', tone: 'success' };
  if (/office/i.test(status ?? '')) return { label: 'Sold in the office only', tone: 'neutral' };
  return { label: status ?? 'Not for sale', tone: 'neutral' };
};

/** How long a membership lasts. */
export const membershipLength = ({ expiryType, expiryDays }: Pick<ProductRecord, 'expiryType' | 'expiryDays'>): string | null => {
  if (!expiryType) return null;
  if (expiryType === 'Days') return expiryDays ? `${expiryDays} days from purchase` : null;
  if (/never/i.test(expiryType)) return 'For life';
  return `Until the next ${expiryType}`;
};

/** Where a submission stands: marked, or waiting for a tutor. */
export const submissionStanding = ({ markedOn, submittedOn }: Pick<SubmissionRecord, 'markedOn' | 'submittedOn'>): Standing => {
  if (markedOn) return { label: 'Marked', tone: 'success' };
  if (submittedOn) return { label: 'Submitted, waiting to be marked', tone: 'attention' };
  return { label: 'Not submitted', tone: 'neutral' };
};

/** Where a certificate stands. Revoked outranks everything; printed outranks awarded. */
export const certificateStanding = ({ revokedOn, printedOn, issuedOn }: Pick<CertificateRecord, 'revokedOn' | 'printedOn' | 'issuedOn'>): Standing => {
  if (revokedOn) return { label: 'Revoked', tone: 'attention' };
  if (printedOn) return { label: 'Printed', tone: 'success' };
  if (issuedOn) return { label: 'Issued', tone: 'success' };
  return { label: 'Awarded, not printed yet', tone: 'neutral' };
};

/** A certificate's kind and what it is in: "Statement of attainment towards CHC33021 Certificate III in Individual Support". */
export const certificateTitle = (certificate: Pick<CertificateRecord, 'isQualification' | 'nationalCode' | 'level' | 'title'>): string => {
  const what = [certificate.nationalCode, certificate.level, certificate.title].filter(Boolean).join(' ');
  if (certificate.isQualification) return what || 'Qualification';
  return what ? `Statement of attainment towards ${what}` : 'Statement of attainment';
};

/** A payslip's total across its lines, to the cent. */
export const payslipTotal = ({ paylines }: Pick<PayslipRecord, 'paylines'>): number =>
  Math.round(paylines.reduce((sum, line) => sum + (line.quantity ?? 1) * (line.value ?? 0), 0) * 100) / 100;

/** Where a reported date comes from, in words. */
export const dateSource = (overridden: boolean | undefined): string => overridden ? 'Set by hand' : 'Worked out from the class';

/** Assessment work for an outcome, in the order it happens. Undefined when the service sent none or there is none. */
export const assessmentProgress = (progression: OutcomeRecord['progression']): { label: string; count: number }[] | undefined => {
  if (!progression) return undefined;
  const steps = [
    { label: 'Not yet released', count: progression.notReleased ?? 0 },
    { label: 'Released, not submitted', count: progression.released ?? 0 },
    { label: 'Submitted, not marked', count: progression.submitted ?? 0 },
    { label: 'Marked', count: progression.marked ?? 0 }
  ];
  return steps.some(step => step.count > 0) ? steps : undefined;
};

/** The funding identifiers reported for an outcome, only those that are set. */
export const fundingIdentifiers = (outcome: Pick<OutcomeRecord, 'vetPurchasingContractID' | 'vetPurchasingContractScheduleID' | 'vetFundingSourceStateID' | 'specificProgramIdentifier'>): { label: string; value: string }[] =>
  [
    { label: 'Purchasing contract', value: outcome.vetPurchasingContractID },
    { label: 'Contract schedule', value: outcome.vetPurchasingContractScheduleID },
    { label: 'State funding source', value: outcome.vetFundingSourceStateID },
    { label: 'Specific program', value: outcome.specificProgramIdentifier }
  ].filter((item): item is { label: string; value: string } => Boolean(item.value));

/** Only a web address is offered as a link; anything else the service sends in its place is not. */
export const safeWebAddress = (value: string | null | undefined): string | undefined => {
  try {
    const url = new URL(value ?? '');
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : undefined;
  } catch { return undefined; }
};

/** A recommendation score in the usual three bands: 9 or 10 promotes, 7 or 8 is neutral, 6 or less detracts. */
export const recommendation = (score: number | null): Standing | undefined => {
  if (score === null || score === undefined) return undefined;
  if (score >= 9) return { label: 'Would recommend', tone: 'success' };
  if (score >= 7) return { label: 'Neutral', tone: 'neutral' };
  return { label: 'Would not recommend', tone: 'attention' };
};

/** Where a piece of feedback stands as a testimonial. */
export const feedbackStanding = ({ visibility }: Pick<SurveyRecord, 'visibility'>): Standing => {
  if (visibility === 'Public testimonial') return { label: 'Published as a testimonial', tone: 'success' };
  if (visibility === 'Waiting review') return { label: 'Waiting for review', tone: 'attention' };
  if (visibility === 'Hidden by student') return { label: 'Hidden by the student', tone: 'neutral' };
  return { label: visibility ?? 'Not a testimonial', tone: 'neutral' };
};

/** Who can see a document, in a sentence. */
export const documentAccess = ({ access, removed }: Pick<DocumentRecord, 'access' | 'removed'>): Standing => {
  if (removed) return { label: 'In the bin', tone: 'attention' };
  if (access === 'Public') return { label: 'Anyone on the website can see it', tone: 'attention' };
  if (access === 'Link') return { label: 'Anyone with the link can see it', tone: 'attention' };
  if (access === 'Tutors and enrolled students') return { label: 'Tutors and enrolled students can see it', tone: 'neutral' };
  if (access === 'Tutors only') return { label: 'Tutors can see it', tone: 'neutral' };
  return { label: 'Staff only', tone: 'success' };
};

/** The list key for a record type named by the server, where this client has a list for it. */
export const ATTACHED_TO: Readonly<Record<string, string>> = {
  Contact: 'Contact', Course: 'Course', CourseClass: 'CourseClass', Enrolment: 'Enrolment', Invoice: 'AbstractInvoice', Site: 'Site', Room: 'Room',
  Application: 'Application', Certificate: 'Certificate', Assessment: 'Assessment', PriorLearning: 'PriorLearning', Lead: 'Lead'
};

/** What an audit entry records, in a word a person would use. */
export const auditAction = (action: string | null): string => {
  const known: Record<string, string> = { CREATE: 'Created', UPDATE: 'Changed', DELETE: 'Deleted', SCRIPT_EXECUTED: 'Script run', SCRIPT_FAILED: 'Script failed', COLLISION: 'Two changes at once', VALIDATION_FAILED: 'Change refused' };
  return action ? known[action] ?? action.charAt(0) + action.slice(1).toLowerCase().replace(/_/g, ' ') : 'Not recorded';
};

/** A record type as the server names it, in words: "AssessmentSubmission" reads "Assessment submission". */
export const entityInWords = (identifier: string | null): string =>
  identifier ? identifier.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^(.)(.*)$/, (_, first: string, rest: string) => first + rest.toLowerCase()) : 'Record';
