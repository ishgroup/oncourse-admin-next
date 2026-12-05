/** A calendar day some days from another, as the server's search language writes one: 2026-12-19. */
export const dayAhead = (from: Date, days: number): string => {
  const at = new Date(from.getFullYear(), from.getMonth(), from.getDate() + days);
  const two = (value: number) => String(value).padStart(2, '0');
  return `${at.getFullYear()}-${two(at.getMonth() + 1)}-${two(at.getDate())}`;
};

export interface Attention {
  key: string;
  /** Said after the count: "3 applications waiting for an answer". One and many. */
  one: string;
  many: string;
  /** What the card says when there is nothing. */
  clear: string;
  entity: string;
  /** In the server's own filter language, as the existing client's built-in filters write it. */
  filter: string;
  /** For classes, each row also says how full it is. */
  places?: boolean;
  /** The column that names the record, and the one worth saying beside it, where the usual guess would pick poorly. */
  name?: string;
  detail?: string;
}

/** What Today asks about, in the order it is shown. Each is one question to a list the person can already open. */
export const attention = (now: Date): Attention[] => [
  { key: 'on-today', one: 'class is on today', many: 'classes are on today', clear: 'No classes are on today.', entity: 'CourseClass', name: 'course.name', detail: 'uniqueCode', filter: 'startDateTime < tomorrow and endDateTime >= today and isCancelled is false', places: true },
  { key: 'starting', one: 'class starts in the next two weeks', many: 'classes start in the next two weeks', clear: 'No classes start in the next two weeks.', entity: 'CourseClass', name: 'course.name', detail: 'uniqueCode', filter: `startDateTime >= tomorrow and startDateTime < ${dayAhead(now, 15)} and isCancelled is false`, places: true },
  { key: 'applications', one: 'application is waiting for an answer', many: 'applications are waiting for an answer', clear: 'No applications are waiting.', entity: 'Application', name: 'student.contact.fullName', detail: 'course.name', filter: '((status == NEW) or (status == IN_PROGRESS)) and ((enrolBy >= today) or (enrolBy == null))' },
  { key: 'marking', one: 'submission is waiting to be marked', many: 'submissions are waiting to be marked', clear: 'Nothing is waiting to be marked.', entity: 'AssessmentSubmission', name: 'studentName', detail: 'assessmentName', filter: 'markedOn is null' },
  { key: 'overdue', one: 'invoice is overdue', many: 'invoices are overdue', clear: 'No invoices are overdue.', entity: 'AbstractInvoice', name: 'invoiceNumber', detail: 'contact.fullName', filter: 'overdue > 0 and amountOwing > 0 and dateDue < today and type == 1' },
  { key: 'leads', one: 'lead is open', many: 'leads are open', clear: 'No leads are open.', entity: 'Lead', name: 'customer.fullName', detail: 'nextActionOn', filter: '(status == OPEN)' }
];
