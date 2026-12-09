import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { fakeServer } from '../test-server';
import { newWaitingBody, placesProblem } from './AddToWaitingList';

afterEach(() => { vi.unstubAllGlobals(); });

const course = (more: object = {}) => ({ id: 9, name: 'Barista Basics', code: 'BAR', status: 'Enabled', enrolmentType: 'Open enrolment', allowWaitingLists: true, isVET: false, isTraineeship: false, qualNationalCode: null, qualTitle: null, qualLevel: null, fieldOfEducation: null, reportableHours: 6, currentClassesCount: 0, futureClasseCount: 0, selfPacedclassesCount: 0, unscheduledClasseCount: 0, passedClasseCount: 0, cancelledClassesCount: 0, studentWaitingListCount: 0, modules: [], ...more });
const found = (entity: string) => entity === 'Contact' ? [{ id: '7', values: ['Sam', 'Lee', 'sam@example.test'] }] : undefined;
const open = (more: object = {}, rec: object = {}) => { const calls = fakeServer({ single: { course: { '9': course(rec) } }, plainSearch: found, ...more }); render(<MemoryRouter initialEntries={['/list/courses/9']}><App /></MemoryRouter>); return calls; };
const part = async () => within((await screen.findByRole('heading', { level: 2, name: 'Add to the waiting list' })).closest('section') as HTMLElement);
const posts = (calls: { method: string; url: string; body?: unknown }[]) => calls.filter(call => call.method === 'POST' && call.url === '/a/v1/list/entity/waitingList');
const pick = async (section: ReturnType<typeof within>) => {
  fireEvent.change(section.getByLabelText('Find the student'), { target: { value: 'sam' } });
  fireEvent.click(section.getByRole('button', { name: 'Search' }));
  fireEvent.click(await section.findByRole('button', { name: 'Add' }));
};

describe('adding a student to a waiting list', () => {
  it('finds only students, and adds the one chosen with the places and note', async () => {
    const calls = open();
    const section = await part();
    await pick(section);
    expect(calls.find(call => call.url.includes('/list/plain?entity=Contact'))?.url).toContain(encodeURIComponent('isStudent is true'));
    fireEvent.change(section.getByLabelText('Places wanted'), { target: { value: '2' } });
    fireEvent.change(section.getByLabelText(/^Staff note/), { target: { value: 'Prefers evenings.' } });
    expect(posts(calls)).toHaveLength(0);
    fireEvent.click(section.getByRole('button', { name: 'Add to the waiting list' }));
    expect((await section.findByRole('status')).textContent).toBe('Added. Sam Lee is on the waiting list for Barista Basics.');
    expect(posts(calls)[0]?.body).toEqual({ contactId: 7, courseId: 9, studentCount: 2, privateNotes: 'Prefers evenings.', studentNotes: null, sites: [], tags: [], customFields: {} });
  });
  it('shows the server reason when the student is already waiting, and keeps the form', async () => {
    open({ waitingTrouble: 'Waiting list for this student and course already exists!' });
    const section = await part();
    await pick(section);
    fireEvent.click(section.getByRole('button', { name: 'Add to the waiting list' }));
    expect((await section.findByRole('alert')).textContent).toBe('Nothing was saved. Waiting list for this student and course already exists!');
    expect(section.getByRole('button', { name: 'Add to the waiting list' })).toBeTruthy();
  });
  it('locks the form when no answer comes, so nobody is added twice', async () => {
    const calls = open({ waitingTrouble: 'saved-then-lost' });
    const section = await part();
    await pick(section);
    fireEvent.click(section.getByRole('button', { name: 'Add to the waiting list' }));
    expect((await section.findByRole('alert')).textContent).toContain('it is not known whether Sam Lee was added');
    expect(section.queryByRole('button', { name: 'Add to the waiting list' })).toBeNull();
    expect(section.queryByLabelText('Find the student')).toBeNull();
    expect(posts(calls)).toHaveLength(1);
  });
  it('will not send zero places', async () => {
    const calls = open();
    const section = await part();
    await pick(section);
    fireEvent.change(section.getByLabelText('Places wanted'), { target: { value: '0' } });
    fireEvent.click(section.getByRole('button', { name: 'Add to the waiting list' }));
    expect(section.getByText('Enter a whole number, 1 or more.')).toBeTruthy();
    expect(posts(calls)).toHaveLength(0);
  });
  it('is not offered when the course does not allow waiting lists, or the role may not add', async () => {
    open({}, { allowWaitingLists: false });
    await screen.findByRole('heading', { level: 1, name: 'Barista Basics' });
    expect(screen.queryByRole('heading', { level: 2, name: 'Add to the waiting list' })).toBeNull();
  });
  it('is hidden from a role that may not add to waiting lists', async () => {
    open({ readOnly: ['WaitingList'] });
    await screen.findByRole('heading', { level: 1, name: 'Barista Basics' });
    await vi.waitFor(() => expect(screen.queryByRole('heading', { level: 2, name: 'Add to the waiting list' })).toBeNull());
  });
  it('builds the body and checks the places', () => {
    expect(newWaitingBody(9, 7, 1, '  ')).toEqual({ contactId: 7, courseId: 9, studentCount: 1, privateNotes: null, studentNotes: null, sites: [], tags: [], customFields: {} });
    expect(placesProblem('1')).toBeUndefined();
    expect(placesProblem('1.5')).toBe('Enter a whole number, 1 or more.');
  });
});
