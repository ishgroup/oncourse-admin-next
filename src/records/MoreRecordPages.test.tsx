import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { fakeServer, type FakeList } from '../test-server';
import { applicationStanding, paymentSplit, paymentStanding, siteKinds, siteSeats } from './recordRules';

afterEach(() => { vi.unstubAllGlobals(); });

const list = (title: string, attribute: string, rows: [string, string][]): FakeList => ({ columns: [{ title, attribute, visible: true }], rows: rows.map(([id, value]) => ({ id, values: [value] })) });
const room = { id: 5, name: 'Kitchen 2', seatedCapacity: 16, siteId: 4, directions: 'Second door past reception', facilities: null, virtualRoomUrl: null };
const site = {
  id: 4, name: 'Morwell campus', isAdministrationCentre: true, isVirtual: false, isShownOnWeb: true, street: '1 High St', suburb: 'Morwell', state: 'VIC', postcode: '3840',
  country: { id: 1, name: 'Australia' }, timezone: 'Australia/Melbourne', drivingDirections: null, publicTransportDirections: 'Bus 2 from the station', specialInstructions: null,
  rooms: [room, { ...room, id: 6, name: 'Room 1', seatedCapacity: null }]
};
const application = { id: 12, contactId: 7, studentName: 'Sam Lee', courseId: 9, courseName: 'Entry to Care', applicationDate: '2027-02-01', status: 'Offered', source: 'web', feeOverride: 0, enrolBy: '2027-03-01', createdBy: null, reason: 'Eligible for a funded place', createdOn: '2027-02-01T01:00:00.000Z' };
const waiting = { id: 8, contactId: 7, studentName: 'Sam Lee', courseId: 9, courseName: 'Entry to Care', studentCount: 2, studentNotes: 'Evenings only', privateNotes: null, createdOn: '2027-02-01T01:00:00.000Z' };
const payment = {
  id: 21, payerId: 7, payerName: 'Sam Lee', paymentInType: 'Credit card', status: 'Success', amount: 150, accountInName: 'Deposited funds', source: 'web', datePayed: '2027-02-05', dateBanked: null,
  createdBy: 'Alex Nguyen', administrationCenterName: 'Morwell campus', invoices: [{ id: 3, dateDue: '2027-02-15', invoiceNumber: 104, amountOwing: 120, amount: 120 }]
};

const server = () => fakeServer({
  single: { site: { '4': site }, room: { '5': room }, application: { '12': application }, waitingList: { '8': waiting }, paymentIn: { '21': payment } },
  records: { CourseClass: list('Code', 'uniqueCode', [['200', 'BAR-3']]) }
});
const open = (path: string) => render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>);
const text = async (name: string) => (await screen.findByRole('region', { name })).textContent;

describe('more record pages', () => {
  it('show an application with where it stands, the offer and links to the student and the course', async () => {
    server();
    open('/list/applications/12');
    expect(await screen.findByRole('heading', { level: 1, name: 'Sam Lee' })).toBeTruthy();
    expect(screen.getByRole('list', { name: 'Status' }).textContent).toBe('Offered, waiting for the student');
    expect(await text('The offer')).toContain('$0.00');
    expect(await text('Reason')).toContain('Eligible for a funded place');
    const who = screen.getByRole('region', { name: 'Who and what' });
    expect(within(who).getByRole('link', { name: 'Sam Lee' }).getAttribute('href')).toBe('/list/contacts/7');
    expect(within(who).getByRole('link', { name: 'Entry to Care' }).getAttribute('href')).toBe('/list/courses/9');
  });

  it('show a waiting list entry with the places wanted and what the student said', async () => {
    server();
    open('/list/waitingLists/8');
    expect(await text('The request')).toContain('2');
    expect(await text('From the student')).toContain('Evenings only');
    expect(screen.queryByRole('region', { name: 'Staff notes' })).toBeNull();
  });

  it('show a payment with what it paid, what is left over and that it is not banked', async () => {
    server();
    open('/list/paymentsIn/21');
    expect(await screen.findByRole('heading', { level: 1, name: 'Payment from Sam Lee' })).toBeTruthy();
    expect(screen.getByRole('list', { name: 'Status' }).textContent).toBe('Received');
    expect(await text('Amount')).toContain('$30.00 of this is not against an invoice');
    expect(await text('Banking')).toContain('Not banked yet');
    expect(within(screen.getByRole('region', { name: 'Invoices paid' })).getByRole('link', { name: 'Invoice 104' }).getAttribute('href')).toBe('/list/invoices/3');
  });

  it('show a site with its address, its rooms and the classes held there', async () => {
    const calls = server();
    open('/list/sites/4');
    expect(await screen.findByRole('heading', { level: 1, name: 'Morwell campus' })).toBeTruthy();
    expect(await text('Where')).toContain('1 High St, Morwell VIC 3840, Australia');
    expect(await text('Size')).toContain('16 seats in 2 rooms');
    expect(within(screen.getByRole('region', { name: 'Rooms' })).getByRole('link', { name: 'Kitchen 2' }).getAttribute('href')).toBe('/list/rooms/5');
    const classes = await screen.findByRole('region', { name: 'Classes held here' });
    expect((await within(classes).findByRole('link', { name: 'BAR-3' })).getAttribute('href')).toBe('/list/classes/200');
    expect(calls.filter(call => call.url.includes('/a/v1/list?')).map(call => (call.body as { search?: string }).search)).toContain('room.site.id == 4');
  });

  it('show a room with its seats, how to find it and a way to its site', async () => {
    const calls = server();
    open('/list/rooms/5');
    expect(await screen.findByRole('heading', { level: 1, name: 'Kitchen 2' })).toBeTruthy();
    expect(await text('The room')).toContain('16');
    expect(await text('Finding the room')).toContain('Second door past reception');
    expect(within(screen.getByRole('region', { name: 'Where' })).getByRole('link', { name: 'Open the site' }).getAttribute('href')).toBe('/list/sites/4');
    await screen.findByRole('region', { name: 'Classes held here' });
    expect(calls.filter(call => call.url.includes('/a/v1/list?')).map(call => (call.body as { search?: string }).search)).toContain('room.id == 5');
  });
});

describe('rules for the new record types', () => {
  it('say who an application is waiting on', () => {
    expect(applicationStanding({ status: 'New' })).toEqual({ label: 'New, waiting for review', tone: 'attention' });
    expect(applicationStanding({ status: 'Offered' }).tone).toBe('neutral');
    expect(applicationStanding({ status: 'Accepted' }).tone).toBe('success');
    expect(applicationStanding({ status: 'Withdrawn' })).toEqual({ label: 'Withdrawn', tone: 'neutral' });
  });

  it('call a payment received only when it succeeded', () => {
    expect(paymentStanding({ status: 'Success' }).label).toBe('Received');
    expect(paymentStanding({ status: 'Card declined' }).tone).toBe('attention');
    expect(paymentStanding({ status: 'Queued' }).tone).toBe('neutral');
  });

  it('work out what a payment paid and what is left', () => {
    expect(paymentSplit({ amount: 150, invoices: [{ id: 1, dateDue: null, invoiceNumber: 1, amountOwing: 0, amount: 100.1 }, { id: 2, dateDue: null, invoiceNumber: 2, amountOwing: 0, amount: 19.9 }] })).toEqual({ applied: 120, left: 30 });
    expect(paymentSplit({ amount: null, invoices: [] })).toEqual({ applied: 0, left: 0 });
  });

  it('describe a site and count its seats', () => {
    expect(siteKinds({ isVirtual: true, isAdministrationCentre: false, isShownOnWeb: false }).map(kind => kind.label)).toEqual(['Online', 'Not on the website']);
    expect(siteSeats({ rooms: [{ ...room }, { ...room, seatedCapacity: null }] })).toBe(16);
  });
});
