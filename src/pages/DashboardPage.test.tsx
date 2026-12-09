import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { fakeServer, type FakeList } from '../test-server';
import { attention, dayAhead } from './todayRules';

const enrolments: FakeList = {
  columns: [{ title: 'Student', attribute: 'student.contact.fullName', visible: true }, { title: 'Course', attribute: 'courseClass.course.name', visible: true }],
  rows: [{ id: '31', values: ['Sam Lee', 'Barista Basics'] }, { id: '32', values: ['Kim Tran', 'First Aid'] }, { id: '33', values: ['Ari Cole', 'First Aid'] }],
  selects: { 'createdOn >= today': ['31', '32'], 'status in (FAILED': ['33'] }
};
const payments: FakeList = { columns: [{ title: 'Payer', attribute: 'payer.fullName', visible: true }, { title: 'Amount', attribute: 'amount', visible: true }], rows: [{ id: '54', values: ['Sam Lee', '165.00'] }], selects: { 'createdOn >= today': ['54'] } };

afterEach(() => { vi.unstubAllGlobals(); });

const column = (title: string, attribute: string, more: object = {}) => ({ title, attribute, visible: true, ...more });
const classes: FakeList = {
  columns: [column('Course', 'course.name'), column('Code', 'code'), column('Starts', 'startDateTime', { type: 'Datetime' })],
  rows: [{ id: '200', values: ['Barista Basics', 'BAR-3', '2027-02-08T07:00:00.000Z'] }, { id: '201', values: ['First Aid', 'FA-14', '2027-02-09T07:00:00.000Z'] }],
  selects: { 'startDateTime < tomorrow': [], 'startDateTime >= tomorrow and startDateTime <': ['200', '201'] }
};
const applications: FakeList = {
  columns: [column('Student', 'student.contact.fullName'), column('Course', 'course.name')],
  rows: Array.from({ length: 7 }, (_, index) => ({ id: String(index + 1), values: [`Student ${index + 1}`, 'Entry to Care'] })),
  selects: { '(status == NEW)': ['1', '2', '3', '4', '5', '6', '7'] }
};
const invoices: FakeList = { columns: [column('Invoice number', 'invoiceNumber'), column('Name', 'contact.fullName')], rows: [{ id: '9', values: ['1009', 'Sam Lee'] }], selects: { 'overdue > 0': ['9'] } };
const record = (id: number, enrolled: number) => ({ record: { id, code: '3', courseCode: 'BAR', courseName: 'Barista Basics', successAndQueuedEnrolmentsCount: enrolled, maximumPlaces: 12, minimumPlaces: 6, isCancelled: false } });
const open = (denied: string[] = [], more: object = {}) => {
  const calls = fakeServer({ denied, ...more, records: { CourseClass: classes, Application: applications, AbstractInvoice: invoices, Enrolment: enrolments, PaymentIn: payments, Contact: { columns: [], rows: [] }, Lead: { columns: [], rows: [] } }, classes: { '200': record(200, 2), '201': record(201, 12) } });
  render(<MemoryRouter initialEntries={['/']}><App /></MemoryRouter>);
  return calls;
};

describe('what the dashboard asks', () => {
  it("asks about problems in the design system's order, then the work queues", () => {
    const waiting = attention(new Date(2026, 11, 8)).filter(item => item.group === 'waiting').map(item => item.key);
    expect(waiting).toEqual(['below-minimum', 'no-tutor', 'overdue', 'payment-pending', 'failed', 'applications', 'marking', 'leads']);
  });
  it('asks the server for classes below their minimum, starting within 30 days, not cancelled', () => {
    expect(attention(new Date(2026, 11, 8)).find(entry => entry.key === 'below-minimum')?.filter).toBe('isMinEnrolments == false and isCancelled is false and startDateTime < 2027-01-08 and startDateTime >= tomorrow');
  });
  it('writes a day ahead across a month end', () => {
    expect(dayAhead(new Date(2026, 11, 20), 15)).toBe('2027-01-04');
  });
});

describe('the dashboard', () => {
  it('greets, and says how many things need you once every answer is in', async () => {
    open();
    expect(await screen.findByRole('heading', { level: 1, name: /^Good (morning|afternoon|evening), / })).toBeTruthy();
    expect(await screen.findByText(/ · 9 things need you · 0 sessions today$/)).toBeTruthy();
  });

  it('lists what needs you as one row per record, saying what is wrong, linked to the record', async () => {
    open();
    const needs = within(await screen.findByRole('region', { name: 'Needs you' }));
    const row = await needs.findByRole('link', { name: /Invoice 1009 is overdue/ });
    expect(row.textContent).toContain('Sam Lee');
    expect(within(row).getByText('Overdue').className).toBe('oc-badge oc-badge--bad');
    expect(await needs.findByRole('heading', { name: 'Needs you (9)' })).toBeTruthy();
  });

  it('shows up to five of each kind, problems first, and says each list has the rest', async () => {
    open();
    const needs = within(await screen.findByRole('region', { name: 'Needs you' }));
    await needs.findByText('Showing up to 5 of each kind; each list has the rest.');
    expect(needs.getAllByRole('listitem').map(item => item.querySelector('.dash-row-title')?.textContent)).toEqual(['Invoice 1009 is overdue', 'Ari Cole: enrolment failed', 'Student 1 applied', 'Student 2 applied', 'Student 3 applied', 'Student 4 applied', 'Student 5 applied']);
  });

  it('counts this week against the one before, and links overdue invoices to their quick filter', async () => {
    open();
    const overdue = within(await screen.findByRole('region', { name: 'Overdue invoices' }));
    expect(await overdue.findByText('1')).toBeTruthy();
    expect(overdue.getByRole('link', { name: 'Open the overdue ones' }).getAttribute('href')).toBe('/list/invoices?c=overdue');
    expect(screen.getByRole('region', { name: 'Enrolments, last 7 days' })).toBeTruthy();
  });

  it('asks nothing about a list this person cannot open', async () => {
    const calls = open(['AbstractInvoice']);
    await screen.findByRole('region', { name: 'Needs you' });
    expect(screen.queryByRole('region', { name: 'Overdue invoices' })).toBeNull();
    expect(calls.filter(call => call.url.includes('entity=AbstractInvoice') && call.url.startsWith('/a/v1/list?'))).toHaveLength(0);
  });

  it("lists today's sessions with the time, the room and the tutor, or says there is no tutor", async () => {
    const now = new Date();
    const at = (hour: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour).toISOString();
    open([], { sessions: [
      { id: 1, start: at(9), end: at(12), name: 'Barista Basics', code: 'BAR-3', room: 'Kitchen 2', site: 'Main campus', tutors: ['Rosa Example'], classId: 200 },
      { id: 2, start: at(13), end: at(15), name: 'First Aid', code: 'FA-14', room: null, site: null, tutors: [], classId: 201 }
    ] });
    const card = within(await screen.findByRole('region', { name: "Today's sessions" }));
    const first = await card.findByRole('link', { name: /Barista Basics/ });
    expect(first.getAttribute('href')).toBe('/list/classes/200');
    expect(first.textContent).toContain('Kitchen 2 · Rosa Example');
    expect(card.getByRole('link', { name: /First Aid/ }).textContent).toContain('No room set · No tutor');
    expect(card.getByRole('link', { name: 'Timetable' }).getAttribute('href')).toBe('/timetable');
  });

  it('puts a failing scheduled script among the problems', async () => {
    open([], { gets: { '/list/entity/script/statistic': [{ id: 2, name: 'Overdue reminders', lastRuns: [{ date: new Date().toISOString(), status: 'Script failed' }] }] } });
    const needs = within(await screen.findByRole('region', { name: 'Needs you' }));
    expect((await needs.findByRole('link', { name: /Overdue reminders is failing/ })).getAttribute('href')).toBe('/automation/script/2');
  });

  it('starts an enrolment from the page', async () => {
    open();
    await userEvent.click(await screen.findByRole('button', { name: 'Quick enrol' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Front desk' })).toBeTruthy();
  });
});
