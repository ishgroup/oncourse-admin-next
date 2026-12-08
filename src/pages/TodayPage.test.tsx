import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { fakeServer, type FakeList } from '../test-server';
import { attention, brief, dayAhead } from './todayRules';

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
const card = (name: RegExp) => screen.findByRole('region', { name });

describe('Needs you', () => {
  it("asks about problems in the design system's order, then the work queues", () => {
    const waiting = attention(new Date(2026, 11, 8)).filter(item => item.group === 'waiting').map(item => item.key);
    expect(waiting).toEqual(['below-minimum', 'no-tutor', 'overdue', 'payment-pending', 'failed', 'applications', 'marking', 'leads']);
  });

  it('asks the server for classes below their minimum, starting within 30 days, not cancelled', () => {
    const item = attention(new Date(2026, 11, 8)).find(entry => entry.key === 'below-minimum');
    expect(item?.filter).toBe('isMinEnrolments == false and isCancelled is false and startDateTime < 2027-01-08 and startDateTime >= tomorrow');
    expect(item?.places).toBe(true);
  });
});

describe('Today', () => {
  it('answers each question with a count from the live records, and says so plainly when there is nothing', async () => {
    open();
    expect(await within(await card(/classes start in the next two weeks/)).findByText('2')).toBeTruthy();
    expect(await within(await card(/invoice is overdue/)).findByText('1')).toBeTruthy();
    expect(await screen.findByText('No classes are on today.')).toBeTruthy();
  });

  it('names what is waiting and links each to its record and its list', async () => {
    open();
    const soon = within(await card(/classes start in the next two weeks/));
    expect((await soon.findByRole('link', { name: 'Barista Basics' })).getAttribute('href')).toBe('/list/classes/200');
    expect(soon.getByRole('link', { name: 'Open Classes' }).getAttribute('href')).toBe('/list/classes');
  });

  it('says how full each class is and flags one below its minimum', async () => {
    open();
    const soon = within(await card(/classes start in the next two weeks/));
    expect(await soon.findByText('4 more needed to reach the minimum of 6')).toBeTruthy();
    expect(await soon.findByText('Full')).toBeTruthy();
  });

  it('shows five and says how many there are', async () => {
    open();
    const waiting = await card(/applications are waiting for an answer/);
    expect(await within(waiting).findByText('Showing 5 of 7.')).toBeTruthy();
    expect(within(waiting).getAllByRole('listitem')).toHaveLength(5);
  });

  it('asks nothing about a list this person cannot open', async () => {
    const calls = open(['AbstractInvoice']);
    await card(/classes start in the next two weeks/);
    expect(screen.queryByRole('region', { name: /overdue/ })).toBeNull();
    expect(calls.filter(call => call.url.includes('entity=AbstractInvoice') && call.url.startsWith('/a/v1/list?'))).toHaveLength(0);
  });

  it('puts the work done most days first: enrol, price, the timetable, payments and invoices', async () => {
    open();
    const tasks = await screen.findByRole('region', { name: 'Common tasks' });
    expect(within(tasks).getAllByRole('link').map(link => [link.querySelector('.task-title')?.textContent, link.getAttribute('href')])).toEqual([
      ['Enrol someone', '/desk'], ['Price an enrolment', '/quote'], ["See today's timetable", '/timetable'], ['Check a payment', '/list/paymentsIn'], ['Find an invoice', '/list/invoices']
    ]);
  });

  it('finds a person from the page, by taking what was typed to the contacts list', async () => {
    open();
    const find = await screen.findByRole('search', { name: 'Find a person' });
    await userEvent.type(within(find).getByLabelText('Find a person'), 'lee');
    await userEvent.click(within(find).getByRole('button', { name: 'Find' }));
    expect(await screen.findByRole('heading', { name: 'Contacts', level: 1 })).toBeTruthy();
    expect((screen.getAllByRole('searchbox')[0] as HTMLInputElement).value).toBe('lee');
  });

  it('counts the enrolments and payments taken today and the enrolments that failed this week', async () => {
    open();
    const soFar = within(await screen.findByRole('list', { name: 'So far today' }));
    expect((await soFar.findByRole('link', { name: '2 enrolments taken today' })).getAttribute('href')).toBe('/list/enrolments');
    expect((await soFar.findByRole('link', { name: '1 payment received today' })).getAttribute('href')).toBe('/list/paymentsIn');
    expect(await within(await card(/enrolment failed in the last week/)).findByText('Ari Cole')).toBeTruthy();
  });

  it('offers no task a role cannot do', async () => {
    open(['PaymentIn', 'Contact'], { readOnly: ['Enrolment'] });
    const tasks = await screen.findByRole('region', { name: 'Common tasks' });
    await card(/classes start in the next two weeks/);
    await vi.waitFor(() => expect(within(tasks).getAllByRole('link').map(link => link.querySelector('.task-title')?.textContent)).toEqual(["See today's timetable", 'Find an invoice']));
    expect(screen.queryByRole('search', { name: 'Find a person' })).toBeNull();
  });

  it('shows today’s sessions in the timetable’s rows, with what is on now', async () => {
    const now = new Date();
    const at = (hour: number, minute = 0) => new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, minute).toISOString();
    open([], { sessions: [{ id: 1, start: at(0), end: at(23, 59), name: 'Barista Basics', code: 'BAR-3', room: 'Kitchen 2', site: 'Main campus', tutors: ['Rosa Example'], classId: 200 }] });
    const on = within(await screen.findByRole('region', { name: 'On today' }));
    // A timeline first: a row for the room, the class placed on it, and the present marked.
    const timeline = within(await on.findByRole('group', { name: 'Sessions by room' }));
    expect((await timeline.findByRole('link', { name: 'Barista Basics' })).getAttribute('href')).toBe('/list/classes/200');
    expect(timeline.getByText('Kitchen 2')).toBeTruthy();
    expect(timeline.getByText(/^Now /)).toBeTruthy();
    // The same sessions as a list, with everything the list says.
    await userEvent.click(on.getByRole('button', { name: 'List' }));
    expect(on.queryByRole('group', { name: 'Sessions by room' })).toBeNull();
    expect((await on.findByRole('link', { name: 'Barista Basics' })).getAttribute('href')).toBe('/list/classes/200');
    expect(on.getByText('On now')).toBeTruthy();
    expect(await on.findByText('4 more needed to reach the minimum of 6')).toBeTruthy();
    expect(on.getByRole('link', { name: 'The next two weeks' }).getAttribute('href')).toBe('/timetable');
    expect(await screen.findByText(/1 class session is on today\./)).toBeTruthy();
  });

  it('shows the scripts that ran most recently at a glance, newest first, with the way to the full page', async () => {
    const hoursAgo = (hours: number) => new Date(Date.now() - hours * 3600000).toISOString();
    open([], { gets: { '/list/entity/script/statistic': [
      { id: 1, name: 'Class reminder', lastRuns: [{ date: hoursAgo(30), status: 'Script executed' }, { date: hoursAgo(6), status: 'Script executed' }] },
      { id: 2, name: 'Overdue invoices', lastRuns: [{ date: hoursAgo(2), status: 'Script failed' }] },
      { id: 3, name: 'Never ran', lastRuns: [] }
    ] } });
    const glance = within(await screen.findByRole('region', { name: 'Scheduled scripts, latest' }));
    expect(glance.getAllByRole('listitem').map(item => [item.querySelector('.mark')?.textContent, item.querySelector('.scripts-glance-name')?.textContent])).toEqual([['Failing', 'Overdue invoices'], ['Passing', 'Class reminder']]);
    expect(glance.getByText('The last 2 to run. 1 failed on its last run.')).toBeTruthy();
    expect(glance.getByRole('link', { name: 'More: all scheduled activity' }).getAttribute('href')).toBe('/scheduled');
    const failedLink = glance.getAllByRole('link').find(link => (link.getAttribute('aria-label') ?? '').includes(', failed: open the script'));
    expect(failedLink?.getAttribute('href')).toMatch(/^\/automation\/script\/\d+$/);
  });

  it('shows nothing about scripts to a role that may not read automation', async () => {
    open();
    await screen.findByRole('region', { name: 'Needs you' });
    await card(/classes start in the next two weeks/);
    expect(screen.queryByRole('region', { name: 'Scheduled scripts, latest' })).toBeNull();
  });

  it('sums the day up in a sentence from what it has counted', async () => {
    open();
    expect(await screen.findByText(/No classes are on today\. 3 things need you\./)).toBeTruthy();
    expect(brief(2, [{ count: 0, one: 'a', many: 'b' }])).toBe('2 class sessions are on today. Nothing is waiting on you.');
    expect(brief(undefined, [{ count: 1, one: 'invoice is overdue', many: 'invoices are overdue' }, { count: undefined, one: 'x', many: 'y' }])).toBe('1 invoice is overdue.');
    expect(brief(0, [{ count: undefined, one: 'x', many: 'y' }])).toBe('No classes are on today.');
  });

  it('folds what is clear into one quiet line and keeps the list to what needs someone', async () => {
    open();
    const waiting = within(await screen.findByRole('region', { name: 'Needs you' }));
    await waiting.findByRole('region', { name: /applications are waiting/ });
    await vi.waitFor(() => expect(waiting.queryByRole('region', { name: /leads? (is|are) open/ })).toBeNull());
    expect(waiting.getByText(/No leads are open\./)).toBeTruthy();
  });
});

describe('what Today asks', () => {
  it('writes a day ahead across a month end', () => {
    expect(dayAhead(new Date(2026, 11, 20), 15)).toBe('2027-01-04');
  });
  it('asks for classes from tomorrow up to two weeks out', () => {
    expect(attention(new Date(2026, 11, 5)).find(item => item.key === 'starting')?.filter).toBe('startDateTime >= tomorrow and startDateTime < 2026-12-20 and isCancelled is false');
  });
});
