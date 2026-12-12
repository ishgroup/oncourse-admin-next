import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { fakeServer } from '../test-server';
import { isFull, waitingOffer } from './deskRules';

afterEach(() => { vi.unstubAllGlobals(); });

const peoplePath = (text: string) => `/list/plain?entity=Contact&columns=firstName,lastName,email&search=${encodeURIComponent(text)}&pageSize=8`;
const classPath = (text: string) => `/list/plain?entity=CourseClass&columns=course.name,uniqueCode,startDateTime,feeIncGst,placesLeft,course.id,course.allowWaitingLists&search=${encodeURIComponent(text)}&pageSize=8`;
const FOUND = '(course.name ~ "pottery" or course.code ~ "pottery" or code ~ "pottery") and isCancelled is false and endDateTime >= today';
const sam = { id: '70', values: ['Sam', 'Lee', 'sam@example.test'] };
const kim = { id: '71', values: ['Kim', 'Tran', null] };
const fullClass = { id: '300', values: ['Pottery', 'POT-1', '2027-02-08T07:00:00.000Z', '120.00', '0', '44', 'true'] };
const openClass = { id: '301', values: ['Pottery', 'POT-2', '2027-03-08T07:00:00.000Z', '120.00', '5', '44', 'true'] };
const noList = { id: '302', values: ['Pottery for schools', 'POT-9', '2027-03-09T07:00:00.000Z', '0.00', '0', '45', 'false'] };
const gets = (rows: object[]) => ({
  [peoplePath(`id == 70`)]: { rows: [sam] }, [peoplePath('id == 71')]: { rows: [kim] },
  [classPath(FOUND)]: { rows }, [classPath('id == 300')]: { rows: [fullClass] }, '/preference/payment/type': []
});
const open = (rows: object[], more: object = {}, path = '/desk?contact=70') => { const calls = fakeServer({ gets: gets(rows), ...more }); render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>); return calls; };
const posts = (calls: { url: string; method: string; body?: unknown }[]) => calls.filter(call => call.method === 'POST' && call.url === '/a/v1/list/entity/waitingList');
const find = async () => { await userEvent.type(await screen.findByLabelText('Find the class'), 'pottery'); };

describe('a full class, as a rule', () => {
  it('is one with no places left; a class that does not count places is never full', () => {
    expect([isFull(0), isFull(-1), isFull(1), isFull(null)]).toEqual([true, true, false, false]);
  });
  it('offers one waiting list entry, in the first person\'s name, for everyone chosen', () => {
    expect(waitingOffer({ courseId: 44, waitingList: true }, [{ id: 70, name: 'Sam Lee' }, { id: 71, name: 'Kim Tran' }])).toEqual({ offer: true, contactId: 70, name: 'Sam Lee', places: 2, courseId: 44 });
  });
  it('offers nothing when the course keeps no waiting list, or nobody is chosen', () => {
    expect(waitingOffer({ courseId: 44, waitingList: false }, [{ id: 70, name: 'Sam Lee' }])).toEqual({ offer: false, why: 'This course does not keep a waiting list.' });
    expect(waitingOffer({ courseId: 44, waitingList: true }, [])).toEqual({ offer: false, why: 'Choose the person first, then come back to this class.' });
  });
});

describe('a full class at the front desk', () => {
  it('is shown with a waiting list button, and an open class beside it with Add', async () => {
    open([fullClass, openClass]);
    await find();
    expect(await screen.findByRole('button', { name: 'Waiting list' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Add' })).toBeTruthy();
  });
  it('is never added to the enrolment: choosing it offers the waiting list instead', async () => {
    const calls = open([fullClass, openClass]);
    await find();
    await userEvent.click(await screen.findByRole('button', { name: 'Waiting list' }));
    const panel = within(screen.getByRole('group', { name: 'Pottery is full' }));
    expect(panel.getByText(/It cannot be enrolled into here/)).toBeTruthy();
    expect(panel.getByText(/Sam Lee can go on the waiting list/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Continue to payment' })).toHaveProperty('disabled', true);
    expect(posts(calls)).toHaveLength(0);
  });
  it('adds the person to the course\'s waiting list in one save, and says so', async () => {
    const calls = open([fullClass]);
    await find();
    await userEvent.click(await screen.findByRole('button', { name: 'Waiting list' }));
    const panel = within(screen.getByRole('group', { name: 'Pottery is full' }));
    await userEvent.click(panel.getByRole('button', { name: 'Add to the waiting list' }));
    expect((await panel.findByRole('status')).textContent).toBe('Added. Sam Lee is on the waiting list for Pottery.');
    expect(posts(calls).map(call => call.body)).toEqual([{ contactId: 70, courseId: 44, studentCount: 1, privateNotes: null, studentNotes: null, sites: [], tags: [], customFields: {} }]);
    expect(panel.queryByRole('button', { name: 'Add to the waiting list' })).toBeNull();
  });
  it('says nothing was saved, with the reason, when the server refuses', async () => {
    open([fullClass], { waitingTrouble: 'This student is already on the waiting list for this course.' });
    await find();
    await userEvent.click(await screen.findByRole('button', { name: 'Waiting list' }));
    const panel = within(screen.getByRole('group', { name: 'Pottery is full' }));
    await userEvent.click(panel.getByRole('button', { name: 'Add to the waiting list' }));
    expect((await panel.findByRole('alert')).textContent).toBe('Nothing was saved. This student is already on the waiting list for this course.');
  });
  it('does not offer a second try when no answer comes back', async () => {
    const calls = open([fullClass], { waitingTrouble: 'lost' });
    await find();
    await userEvent.click(await screen.findByRole('button', { name: 'Waiting list' }));
    const panel = within(screen.getByRole('group', { name: 'Pottery is full' }));
    await userEvent.click(panel.getByRole('button', { name: 'Add to the waiting list' }));
    expect((await panel.findByRole('alert')).textContent).toContain('it is not known whether Sam Lee was added');
    expect(panel.queryByRole('button', { name: 'Add to the waiting list' })).toBeNull();
    expect(posts(calls)).toHaveLength(1);
  });
  it('says so when the course keeps no waiting list', async () => {
    open([noList]);
    await find();
    await userEvent.click(await screen.findByRole('button', { name: 'Full' }));
    const panel = within(screen.getByRole('group', { name: 'Pottery for schools is full' }));
    expect(panel.getByText('This course does not keep a waiting list.')).toBeTruthy();
    expect(panel.queryByRole('button', { name: 'Add to the waiting list' })).toBeNull();
  });
  it('offers no waiting list save to a role that may not add to waiting lists', async () => {
    open([fullClass], { readOnly: ['WaitingList'] });
    await find();
    await userEvent.click(await screen.findByRole('button', { name: 'Waiting list' }));
    const panel = within(screen.getByRole('group', { name: 'Pottery is full' }));
    expect(await panel.findByText('Your role does not include adding to waiting lists.')).toBeTruthy();
    expect(panel.queryByRole('button', { name: 'Add to the waiting list' })).toBeNull();
  });
  it('stops a class that arrives already full from a link, before any price or payment', async () => {
    const calls = open([fullClass], {}, '/desk?contact=70&class=300');
    expect((await screen.findByRole('alert')).textContent).toMatch(/Pottery is (now )?full/);
    expect(screen.queryByRole('button', { name: /^Enrol/ })?.hasAttribute('disabled') ?? true).toBe(true);
    expect(calls.filter(call => call.url === '/a/v1/checkout/submitPayment')).toHaveLength(0);
  });
});
