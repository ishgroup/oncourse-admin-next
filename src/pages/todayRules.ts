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
  /** Where it sits on the page: counted for today, waiting on someone, or coming up. */
  group: 'so-far' | 'waiting' | 'ahead';
  /** For classes, each row also says how full it is. */
  places?: boolean;
  /** The column that names the record, and the one worth saying beside it, where the usual guess would pick poorly. */
  name?: string;
  detail?: string;
}

/** What Today asks about, in the order it is shown. Each is one question to a list the person can already open. */
export const attention = (now: Date): Attention[] => [
  // The daily work seen at two colleges: enrolments and payments taken by the office, and web enrolments that fail.
  { key: 'enrolled-today', group: 'so-far', one: 'enrolment taken today', many: 'enrolments taken today', clear: 'No enrolments yet today.', entity: 'Enrolment', name: 'student.contact.fullName', detail: 'courseClass.course.name', filter: 'createdOn >= today' },
  { key: 'paid-today', group: 'so-far', one: 'payment received today', many: 'payments received today', clear: 'No payments yet today.', entity: 'PaymentIn', filter: 'createdOn >= today' },
  // Problems first, in the design system's Needs you order (Guide, Dashboard): below minimum, no tutor, overdue, payment pending.
  // Then the work queues seen at two colleges: failed web enrolments, applications, marking, leads.
  { key: 'below-minimum', group: 'waiting', one: 'class starting within 30 days is below its minimum', many: 'classes starting within 30 days are below their minimum', clear: 'No class starting within 30 days is below its minimum.', entity: 'CourseClass', name: 'course.name', detail: 'uniqueCode', filter: `isMinEnrolments == false and isCancelled is false and startDateTime < ${dayAhead(now, 31)} and startDateTime >= tomorrow`, places: true },
  { key: 'no-tutor', group: 'waiting', one: 'class running or to come has no tutor', many: 'classes running or to come have no tutor', clear: 'Every class running or to come has a tutor.', entity: 'CourseClass', name: 'course.name', detail: 'uniqueCode', filter: 'tutorRoles is null and isCancelled is false and endDateTime >= today' },
  { key: 'overdue', group: 'waiting', one: 'invoice is overdue', many: 'invoices are overdue', clear: 'No invoices are overdue.', entity: 'AbstractInvoice', name: 'invoiceNumber', detail: 'contact.fullName', filter: 'overdue > 0 and amountOwing > 0 and dateDue < today and type == 1' },
  { key: 'payment-pending', group: 'waiting', one: "enrolment's payment has not completed", many: "enrolments' payments have not completed", clear: 'No enrolment is waiting on a payment.', entity: 'Enrolment', name: 'student.contact.fullName', detail: 'courseClass.course.name', filter: 'status in (IN_TRANSACTION, QUEUED)' },
  { key: 'failed', group: 'waiting', one: 'enrolment failed in the last week', many: 'enrolments failed in the last week', clear: 'No enrolments have failed in the last week.', entity: 'Enrolment', name: 'student.contact.fullName', detail: 'courseClass.course.name', filter: `status in (FAILED, FAILED_NO_PLACES, FAILED_CARD_DECLINED, CORRUPTED) and createdOn >= ${dayAhead(now, -7)}` },
  { key: 'starting', group: 'ahead', one: 'class starts in the next two weeks', many: 'classes start in the next two weeks', clear: 'No classes start in the next two weeks.', entity: 'CourseClass', name: 'course.name', detail: 'uniqueCode', filter: `startDateTime >= tomorrow and startDateTime < ${dayAhead(now, 15)} and isCancelled is false`, places: true },
  { key: 'applications', group: 'waiting', one: 'application is waiting for an answer', many: 'applications are waiting for an answer', clear: 'No applications are waiting.', entity: 'Application', name: 'student.contact.fullName', detail: 'course.name', filter: '((status == NEW) or (status == IN_PROGRESS)) and ((enrolBy >= today) or (enrolBy == null))' },
  { key: 'marking', group: 'waiting', one: 'submission is waiting to be marked', many: 'submissions are waiting to be marked', clear: 'Nothing is waiting to be marked.', entity: 'AssessmentSubmission', name: 'studentName', detail: 'assessmentName', filter: 'markedOn is null' },
  { key: 'leads', group: 'waiting', one: 'lead is open', many: 'leads are open', clear: 'No leads are open.', entity: 'Lead', name: 'customer.fullName', detail: 'nextActionOn', filter: '(status == OPEN)' }
];

export interface Task {
  key: string;
  title: string;
  /** One line on what it is for. */
  about: string;
  to: string;
  /** The record type whose list the person must be able to open, or 'enrol' for the right to enrol. */
  needs: string;
}

/**
 * The work office staff do most days, in the order they reach for it. Taken from what two colleges' own records
 * show: enrolments and payments taken at the desk or by phone come first, then the day's classes.
 */
export const TASKS: readonly Task[] = [
  { key: 'enrol', title: 'Enrol someone', about: 'At the counter or on the phone. Record cash, your own terminal, or pay later.', to: '/desk', needs: 'enrol' },
  { key: 'price', title: 'Price an enrolment', about: 'What it would cost and whether it would be accepted, without making it.', to: '/quote', needs: 'enrol' },
  { key: 'timetable', title: "See today's timetable", about: 'What is on, where, and who is teaching. Open a class for its roll.', to: '/timetable', needs: 'CourseClass' },
  { key: 'payments', title: 'Check a payment', about: 'Payments received, newest first.', to: 'list:PaymentIn', needs: 'PaymentIn' },
  { key: 'invoices', title: 'Find an invoice', about: 'Look up what someone owes or has paid.', to: 'list:AbstractInvoice', needs: 'AbstractInvoice' },
  // Tasks a particular job reaches for. A view names the ones it wants, in its own order.
  { key: 'addPerson', title: 'Add a new person', about: 'Someone not in onCourse yet. Checks for an existing record first.', to: '/people/new', needs: 'Contact' },
  { key: 'enrolments', title: 'Look up an enrolment', about: 'Who is enrolled in what, and its status.', to: 'list:Enrolment', needs: 'Enrolment' },
  { key: 'classes', title: 'Open the classes', about: 'Every class, how full it is and when it runs.', to: 'list:CourseClass', needs: 'CourseClass' },
  { key: 'courses', title: 'Open the courses', about: 'What the college offers and how each is set up.', to: 'list:Course', needs: 'Course' },
  { key: 'rollover', title: 'Roll classes into a new period', about: 'See last period recast into the next, with what would need fixing.', to: '/rollover', needs: 'CourseClass' },
  { key: 'applications', title: 'Answer applications', about: 'Applications waiting for a decision.', to: 'list:Application', needs: 'Application' },
  { key: 'submissions', title: 'Mark assessments', about: 'Submissions waiting to be marked.', to: 'list:AssessmentSubmission', needs: 'AssessmentSubmission' },
  { key: 'outcomes', title: 'Set outcomes', about: 'Results for units and modules.', to: 'list:Outcome', needs: 'Outcome' },
  { key: 'certificates', title: 'Open certificates', about: 'Issued, waiting and revoked.', to: 'list:Certificate', needs: 'Certificate' },
  { key: 'banking', title: 'Open banking deposits', about: 'What has been banked and when.', to: 'list:Banking', needs: 'Banking' }
];

/** The tasks a view shows, in its order. A key that names no task is skipped. */
export const tasksFor = (keys: readonly string[]): Task[] => keys.flatMap(key => TASKS.find(task => task.key === key) ?? []);

/**
 * The day in one or two sentences, from what has been counted so far. It says nothing it has not been told:
 * a count still loading or refused is left out, not guessed.
 */
export const brief = (onToday: number | undefined, waiting: readonly { count: number | undefined; one: string; many: string }[]): string => {
  const parts: string[] = [];
  if (onToday !== undefined) parts.push(onToday === 0 ? 'No classes are on today.' : `${onToday} ${onToday === 1 ? 'class session is' : 'class sessions are'} on today.`);
  const known = waiting.filter(item => item.count !== undefined);
  const open = known.filter(item => (item.count ?? 0) > 0);
  if (open.length > 0) {
    parts.push(open.length === 1 ? `${open[0]?.count} ${open[0]?.count === 1 ? open[0]?.one : open[0]?.many}.` : `${open.length} things need you.`);
  } else if (known.length > 0 && known.length === waiting.length) parts.push('Nothing is waiting on you.');
  return parts.map(part => part.charAt(0).toUpperCase() + part.slice(1)).join(' ');
};
