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
  const calls = fakeServer({ denied, ...more, records: { CourseClass: classes, Application: applications, AbstractInvoice: invoices, Enrolment: enrolments, PaymentIn: payments, Contact: { columns: [], rows: [] } }, classes: { '200': record(200, 2), '201': record(201, 12) } });
  render(<MemoryRouter initialEntries={['/']}><App /></MemoryRouter>);
  return calls;
};
const card = (name: RegExp) => screen.findByRole('region', { name });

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
    expect(await within(await card(/enrolments taken today/)).findByText('2')).toBeTruthy();
    expect(await within(await card(/payment received today/)).findByText('1')).toBeTruthy();
    expect(await within(await card(/enrolment failed in the last week/)).findByText('Ari Cole')).toBeTruthy();
  });

  it('offers no task a role cannot do', async () => {
    open(['PaymentIn', 'Contact'], { readOnly: ['Enrolment'] });
    const tasks = await screen.findByRole('region', { name: 'Common tasks' });
    await card(/classes start in the next two weeks/);
    await vi.waitFor(() => expect(within(tasks).getAllByRole('link').map(link => link.querySelector('.task-title')?.textContent)).toEqual(["See today's timetable", 'Find an invoice']));
    expect(screen.queryByRole('search', { name: 'Find a person' })).toBeNull();
  });

  it('keeps the nine areas one step away', async () => {
    open();
    expect(within(await screen.findByRole('region', { name: 'Areas' })).getAllByRole('link')).toHaveLength(9);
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
