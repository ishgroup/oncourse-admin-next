import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { fakeServer, type FakeList } from '../test-server';
import { attention, dayAhead } from './todayRules';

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
const open = (denied: string[] = []) => {
  const calls = fakeServer({ denied, records: { CourseClass: classes, Application: applications, AbstractInvoice: invoices }, classes: { '200': record(200, 2), '201': record(201, 12) } });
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
