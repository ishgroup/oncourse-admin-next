import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { fakeServer } from '../test-server';

afterEach(() => { vi.unstubAllGlobals(); });

const GROUPS = [
  { id: 1, name: 'Study mode', type: 'Tag', requirements: [{ type: 'Course', mandatory: true, limitToOneTag: true }], childTags: [{ id: 11, name: 'On campus' }, { id: 12, name: 'Online' }] },
  { id: 2, name: 'Department', type: 'Tag', requirements: [{ type: 'Course', mandatory: false, limitToOneTag: false }], childTags: [{ id: 21, name: 'Hospitality' }, { id: 22, name: 'Care' }] },
  { id: 3, name: 'Before a class runs', type: 'Checklist', requirements: [{ type: 'Course' }], childTags: [{ id: 31, name: 'Room booked' }] }
];
const course = () => ({
  id: 3, name: 'Barista Basics', code: 'BAR', status: 'Enabled and visible online', enrolmentType: 'Open enrolment', allowWaitingLists: true, isVET: false, isTraineeship: false,
  qualNationalCode: null, qualTitle: null, qualLevel: null, fieldOfEducation: null, reportableHours: 6, currentClassesCount: 1, futureClasseCount: 0, selfPacedclassesCount: 0, unscheduledClasseCount: 0,
  passedClasseCount: 0, cancelledClassesCount: 0, studentWaitingListCount: 2, modules: [], webDescription: 'KEPT-AS-SENT', customFields: { kept: 'yes' }, tags: [31, 11, 22]
});
const open = (more: object = {}) => {
  const calls = fakeServer({ single: { course: { '3': course() } }, gets: { '/tag/list?entityName=Course': GROUPS }, ...more });
  render(<MemoryRouter initialEntries={['/list/courses/3']}><App /></MemoryRouter>);
  return calls;
};
const section = async () => within((await screen.findByRole('heading', { level: 2, name: 'Tags' })).closest('section') as HTMLElement);
const puts = (calls: { method: string; url: string; body?: unknown }[]) => calls.filter(call => call.method === 'PUT' && call.url === '/a/v1/list/entity/course/3');

describe('tags on a course', () => {
  it('shows the tags by group and leaves checklist items out', async () => {
    open();
    const part = await section();
    expect(await part.findByText('On campus')).toBeTruthy();
    expect(part.getByText('Care')).toBeTruthy();
    expect(part.queryByText('Room booked')).toBeNull();
  });
  it('saves a changed set of tags, keeping the checklist item and sending the rest of the course back as it came', async () => {
    const calls = open();
    const part = await section();
    fireEvent.click(await part.findByRole('button', { name: 'Change' }));
    fireEvent.click(part.getByLabelText('Hospitality'));
    fireEvent.click(part.getByLabelText('Care'));
    expect(part.getByText('Saves the tags. Nothing else changes.')).toBeTruthy();
    fireEvent.click(part.getByRole('button', { name: 'Save' }));
    await part.findByRole('status');
    expect(puts(calls)[0]?.body).toEqual({ ...course(), tags: [31, 11, 21] });
    expect(part.getByText('Hospitality')).toBeTruthy();
    expect(part.queryByText('Care')).toBeNull();
  });
  it('says before sending that a one-only group has two tags', async () => {
    const calls = open();
    const part = await section();
    fireEvent.click(await part.findByRole('button', { name: 'Change' }));
    fireEvent.click(part.getByLabelText('Online'));
    fireEvent.click(part.getByRole('button', { name: 'Save' }));
    expect(part.getByText('Choose only one tag from Study mode.')).toBeTruthy();
    expect(puts(calls)).toHaveLength(0);
  });
  it('says before sending that a needed group has none', async () => {
    const calls = open();
    const part = await section();
    fireEvent.click(await part.findByRole('button', { name: 'Change' }));
    fireEvent.click(part.getByLabelText('On campus'));
    fireEvent.click(part.getByRole('button', { name: 'Save' }));
    expect(part.getByText('Choose a tag from Study mode.')).toBeTruthy();
    expect(puts(calls)).toHaveLength(0);
  });
  it('sends nothing when nothing was changed', async () => {
    const calls = open();
    const part = await section();
    fireEvent.click(await part.findByRole('button', { name: 'Change' }));
    expect(part.getByText('Nothing has changed yet.')).toBeTruthy();
    fireEvent.click(part.getByRole('button', { name: 'Save' }));
    expect(puts(calls)).toHaveLength(0);
  });
  it('says nothing was saved, with the reason, when the server refuses', async () => {
    open({ putTrouble: { course: 'Tag with id = 21 is used for other entities.' } });
    const part = await section();
    fireEvent.click(await part.findByRole('button', { name: 'Change' }));
    fireEvent.click(part.getByLabelText('Hospitality'));
    fireEvent.click(part.getByRole('button', { name: 'Save' }));
    expect((await part.findByRole('alert')).textContent).toContain('Nothing was saved. Tag with id = 21 is used for other entities.');
  });
  it('does not try again when no answer comes back', async () => {
    const calls = open({ putTrouble: { course: 'lost' } });
    const part = await section();
    fireEvent.click(await part.findByRole('button', { name: 'Change' }));
    fireEvent.click(part.getByLabelText('Hospitality'));
    fireEvent.click(part.getByRole('button', { name: 'Save' }));
    await part.findByRole('alert');
    expect(puts(calls)).toHaveLength(1);
    expect(part.queryByRole('button', { name: 'Change' })).toBeNull();
  });
  it('offers no Change to a role that may not change courses', async () => {
    open({ readOnly: ['Course'] });
    const part = await section();
    await part.findByText('On campus');
    await vi.waitFor(() => expect(part.queryByRole('button', { name: 'Change' })).toBeNull());
  });
});
