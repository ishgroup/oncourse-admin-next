/**
 * A view is what one kind of office job needs first: its tasks, its areas of the menu, and what it watches on
 * Today. Choosing a view changes what is shown. It never changes what a role may do: the server decides that,
 * and anything a view leaves off is still under All areas.
 */
export interface RoleView {
  key: string;
  title: string;
  about: string;
  /** Task keys in order, or null for the general set. */
  tasks: readonly string[] | null;
  /** Area keys in order, or null for all nine. */
  areas: readonly string[] | null;
  /** What Today counts and lists, or null for everything. */
  today: readonly string[] | null;
  /** Whether Today shows the day's sessions. */
  sessions: boolean;
  /**
   * The colour of the view's pill, and of Today's background while the view is chosen: the colour of the area
   * the job mostly works in, so it is one of the nine the person already knows. Null is no colour.
   */
  colour: 'enrolments' | 'programs' | 'delivery' | 'finance' | null;
}

export const GENERAL_TASKS: readonly string[] = ['enrol', 'price', 'timetable', 'payments', 'invoices'];

/**
 * The first set comes from what two colleges' records show office staff doing, grouped by the jobs those
 * colleges have. They are a starting point to be corrected by the people who do the work.
 */
export const VIEWS: readonly RoleView[] = [
  { key: 'all', title: 'Everything', about: 'Every area, and the tasks most offices share.', tasks: null, areas: null, today: null, sessions: true, colour: null },
  { key: 'desk', title: 'Front desk', about: 'Enrolling people, taking payments and answering questions at the counter or on the phone.',
    tasks: ['enrol', 'addPerson', 'price', 'payments', 'timetable'], areas: ['enrolments', 'people', 'delivery'], today: ['enrolled-today', 'paid-today', 'payment-pending', 'failed'], sessions: true, colour: 'enrolments' },
  { key: 'programs', title: 'Programs', about: 'Planning what runs: courses, classes, rooms and tutors, and how each class is filling.',
    tasks: ['rollover', 'classes', 'courses', 'timetable', 'applications'], areas: ['programs', 'delivery', 'marketing'], today: ['below-minimum', 'no-tutor', 'starting', 'applications', 'leads'], sessions: true, colour: 'programs' },
  { key: 'training', title: 'Training', about: 'Running classes: rolls, assessment, results and certificates.',
    tasks: ['timetable', 'submissions', 'outcomes', 'certificates', 'classes'], areas: ['delivery', 'compliance', 'people'], today: ['no-tutor', 'marking'], sessions: true, colour: 'delivery' },
  { key: 'finance', title: 'Finance', about: 'What has been paid, what is owed and what has gone wrong with a payment.',
    tasks: ['payments', 'invoices', 'banking', 'enrolments'], areas: ['finance', 'enrolments', 'reports'], today: ['paid-today', 'overdue', 'payment-pending', 'failed'], sessions: false, colour: 'finance' }
];

export const viewByKey = (key: string | null | undefined): RoleView => VIEWS.find(view => view.key === key) ?? (VIEWS[0] as RoleView);
