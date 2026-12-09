/**
 * What the dashboard says, apart from how it is drawn (rule 6). The dashboard follows the design system's
 * Dashboard: a greeting, four numbers, Needs you as one list of rows, and today's sessions.
 */
import type { StatusKind } from '../status/status';
import { dayAhead } from './todayRules';

export const greeting = (hour: number): string => hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

/** "+13 vs previous week", "4 fewer than previous week", "Same as previous week". */
export const versusLastWeek = (now: number | undefined, before: number | undefined): string | undefined => {
  if (now === undefined || before === undefined) return undefined;
  const change = now - before;
  if (change === 0) return 'Same as previous week';
  return change > 0 ? `+${change} vs previous week` : `${-change} fewer than previous week`;
};

/** The four numbers, each one question the server answers with a count. Money totals are left out: the
 *  server has no way to add up amounts in one question, and adding them here would mean reading every row. */
export interface Figure { key: string; label: string; entity: string; filter: string; compare?: string }
export const figures = (now: Date): Figure[] => {
  const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthStart = dayAhead(firstOfMonth, 0);
  return [
    { key: 'enrolments', label: 'Enrolments, last 7 days', entity: 'Enrolment', filter: `createdOn >= ${dayAhead(now, -7)}`, compare: `createdOn >= ${dayAhead(now, -14)} and createdOn < ${dayAhead(now, -7)}` },
    { key: 'invoices', label: 'Invoices this month', entity: 'AbstractInvoice', filter: `invoiceDate >= ${monthStart} and type == 1` },
    { key: 'overdue', label: 'Overdue invoices', entity: 'AbstractInvoice', filter: 'overdue > 0 and amountOwing > 0 and dateDue < today and type == 1' }
  ];
};

/** One row of Needs you: what is wrong, said about the record, with its badge. */
export interface NeedRow { title: string; sub?: string; badge: { kind: StatusKind; text: string } }

export const needRow = (key: string, name: string, detail: string | undefined): NeedRow => {
  switch (key) {
    case 'below-minimum': return { title: `${detail ?? name} is below minimum`, sub: detail ? name : undefined, badge: { kind: 'warn', text: 'Below minimum' } };
    case 'no-tutor': return { title: `${detail ?? name} has no tutor`, sub: detail ? name : undefined, badge: { kind: 'bad', text: 'No tutor' } };
    case 'overdue': return { title: `Invoice ${name} is overdue`, sub: detail, badge: { kind: 'bad', text: 'Overdue' } };
    case 'payment-pending': return { title: `${name}: payment not completed`, sub: detail, badge: { kind: 'warn', text: 'Payment pending' } };
    case 'failed': return { title: `${name}: enrolment failed`, sub: detail, badge: { kind: 'bad', text: 'Failed' } };
    case 'failing-script': return { title: `${name} is failing`, sub: 'Scheduled script', badge: { kind: 'bad', text: 'Failing' } };
    case 'applications': return { title: `${name} applied`, sub: detail, badge: { kind: 'info', text: 'Application' } };
    case 'marking': return { title: `${name}: submission to mark`, sub: detail, badge: { kind: 'info', text: 'To mark' } };
    case 'leads': return { title: `${name} is an open lead`, sub: detail, badge: { kind: 'info', text: 'Lead' } };
    default: return { title: name, sub: detail, badge: { kind: 'off', text: 'Open' } };
  }
};

/** The date line under the greeting: "Wednesday 9 December · 15 things need you · 7 sessions today". */
export const dateLine = (date: string, needs: number | undefined, sessions: number | undefined): string =>
  [date,
    needs === undefined ? undefined : needs === 0 ? 'Nothing needs you' : `${needs} ${needs === 1 ? 'thing needs' : 'things need'} you`,
    sessions === undefined ? undefined : `${sessions} ${sessions === 1 ? 'session' : 'sessions'} today`
  ].filter(Boolean).join(' · ');

/** How many rows Needs you shows before "Show more". */
export const NEEDS_SHOWN = 8;
