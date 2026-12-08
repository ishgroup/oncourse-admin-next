/**
 * Quick filters: one row of buttons above a list, each a question people ask of it (the onCourse design system's
 * list chips). One is chosen at a time. Every expression here has been answered by release 124.2.2: most are the
 * existing client's own filters, and the rest were tried on the Gippsland demo (decision 61).
 * Where his design has a chip the server cannot answer, it is left out and named in `NOT_YET`.
 */
export interface Chip { key: string; title: string; filter: (today: Date) => string }

const day = (from: Date, days: number) => {
  const date = new Date(from.getFullYear(), from.getMonth(), from.getDate() + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

export const CHIPS: Readonly<Record<string, readonly Chip[]>> = {
  Course: [
    { key: 'online', title: 'Visible online', filter: () => 'currentlyOffered == true and isShownOnWeb == true' },
    { key: 'enabled', title: 'Enabled', filter: () => 'currentlyOffered == true and isShownOnWeb == false' }
  ],
  CourseClass: [
    { key: 'running', title: 'In progress', filter: () => 'startDateTime < tomorrow and endDateTime >= today and isCancelled is false' },
    { key: 'upcoming', title: 'Upcoming', filter: () => 'startDateTime >= tomorrow and isCancelled is false' },
    { key: 'below-minimum', title: 'Below minimum', filter: () => 'isMinEnrolments == false and isCancelled is false and endDateTime >= today' },
    { key: 'no-tutor', title: 'No tutor', filter: () => 'tutorRoles is null and isCancelled is false and endDateTime >= today' },
    { key: 'completed', title: 'Completed', filter: () => 'isCancelled is false and endDateTime before today' }
  ],
  Contact: [
    { key: 'students', title: 'Students', filter: () => 'isStudent == true' },
    { key: 'tutors', title: 'Tutors', filter: () => 'isTutor == true' },
    { key: 'companies', title: 'Companies', filter: () => 'isCompany == true' }
  ],
  Enrolment: [
    { key: 'week', title: 'Last 7 days', filter: today => `createdOn >= ${day(today, -7)}` },
    { key: 'successful', title: 'Successful', filter: () => 'status == SUCCESS' },
    { key: 'cancelled', title: 'Cancelled or refunded', filter: () => 'status in (CANCELLED, REFUNDED)' }
  ],
  AbstractInvoice: [
    { key: 'overdue', title: 'Overdue', filter: () => 'overdue > 0 and amountOwing > 0 and dateDue < today and type == 1' },
    { key: 'unpaid', title: 'Unpaid', filter: () => 'amountOwing != null and amountOwing > 0 and type == 1' },
    { key: 'paid', title: 'Paid', filter: () => 'amountOwing == 0 and type == 1' }
  ]
};

/** Chips in the design system that the server has not yet been seen to answer. Each needs trying on a real server first. */
export const NOT_YET: Readonly<Record<string, readonly string[]>> = {
  Course: ['Short courses'],
  CourseClass: ['Nearly full'],
  Contact: ['Owing money'],
  Enrolment: ['Online']
};

export const chipsFor = (entity: string | undefined): readonly Chip[] => (entity ? CHIPS[entity] ?? [] : []);

/** The chip chosen in the address, if it is one this list has. */
export const chosenChip = (entity: string | undefined, key: string | null): Chip | undefined => chipsFor(entity).find(chip => chip.key === key);
