import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { fakeServer } from '../test-server';
import { formProblems } from '../save/EditFields';
import { COURSE_FIELDS } from './courseEdit';

afterEach(() => { vi.unstubAllGlobals(); });

const course = () => ({
  id: 9, name: 'Barista Basics', code: 'BAR', status: 'Enabled and visible online', enrolmentType: 'Open enrolment', allowWaitingLists: true, isVET: false, isTraineeship: false,
  qualNationalCode: null, qualTitle: null, qualLevel: null, fieldOfEducation: null, reportableHours: 6, currentClassesCount: 1, futureClasseCount: 0, selfPacedclassesCount: 0, unscheduledClasseCount: 0,
  passedClasseCount: 0, cancelledClassesCount: 0, studentWaitingListCount: 2, modules: [], webDescription: 'KEPT-AS-SENT', customFields: { kept: 'yes' }
});
const open = (more: object = {}) => { const calls = fakeServer({ single: { course: { '9': course() } }, ...more }); render(<MemoryRouter initialEntries={['/list/courses/9']}><App /></MemoryRouter>); return calls; };
const details = async () => within((await screen.findByRole('heading', { level: 2, name: 'Course details' })).closest('section') as HTMLElement);
const puts = (calls: { method: string; url: string; body?: unknown }[]) => calls.filter(call => call.method === 'PUT' && call.url === '/a/v1/list/entity/course/9');

describe('changing a course', () => {
  it('saves a new status and nothing else', async () => {
    const calls = open();
    const section = await details();
    fireEvent.click(section.getByRole('button', { name: 'Change' }));
    fireEvent.change(section.getByLabelText('Status'), { target: { value: 'Enabled' } });
    expect(section.getByText('Saves Status. Nothing else changes.')).toBeTruthy();
    fireEvent.click(section.getByRole('button', { name: 'Save' }));
    await section.findByRole('status');
    expect(puts(calls)[0]?.body).toEqual({ ...course(), status: 'Enabled' });
  });
  it('renames the page and shows the new way to enrol', async () => {
    open();
    const section = await details();
    fireEvent.click(section.getByRole('button', { name: 'Change' }));
    fireEvent.change(section.getByLabelText('Name'), { target: { value: 'Barista Essentials' } });
    fireEvent.change(section.getByLabelText('How people enrol'), { target: { value: 'Enrolment by application' } });
    fireEvent.click(section.getByRole('button', { name: 'Save' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Barista Essentials' })).toBeTruthy();
    expect(section.getByText('Enrolment by application')).toBeTruthy();
  });
  it('shows the server reason when the code is already used', async () => {
    open({ putTrouble: { course: 'Code must be unique.' } });
    const section = await details();
    fireEvent.click(section.getByRole('button', { name: 'Change' }));
    fireEvent.change(section.getByLabelText(/^Code/), { target: { value: 'FA' } });
    fireEvent.click(section.getByRole('button', { name: 'Save' }));
    expect((await section.findByRole('alert')).textContent).toBe('Nothing was saved. Code must be unique.');
  });
  it('checks the code the way the server does before sending', () => {
    const base = { name: 'x', status: 'Enabled', enrolmentType: 'Open enrolment', allowWaitingLists: 'yes' };
    expect(formProblems(COURSE_FIELDS, { ...base, code: 'BAR.1' })).toEqual({});
    expect(formProblems(COURSE_FIELDS, { ...base, code: '.BAR' }).code).toContain('starts and ends');
    expect(formProblems(COURSE_FIELDS, { ...base, code: 'BAR 1' }).code).toContain('starts and ends');
    expect(formProblems(COURSE_FIELDS, { ...base, code: '' }).code).toBe('Enter code.');
  });
  it('offers no Change to a role that may not change courses', async () => {
    open({ readOnly: ['Course'] });
    const section = await details();
    await vi.waitFor(() => expect(section.queryByRole('button', { name: 'Change' })).toBeNull());
  });
});
