import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { fakeServer } from '../test-server';

afterEach(() => { vi.unstubAllGlobals(); });

const enrolment = { id: 31, studentContactId: 7, studentName: 'Sam Lee', courseClassId: 200, courseClassName: 'Barista Basics BAR-3', status: 'Active', displayStatus: 'Active', confirmationStatus: 'Sent', source: 'web', fundingSource: null, studyReason: null, attendanceType: 'No information', createdOn: '2026-11-01T01:00:00.000Z', invoicesCount: 1, outcomesCount: 0 };
const course = { id: 9, name: 'Barista Basics', code: 'BAR', status: 'Enabled', enrolmentType: 'Open enrolment', allowWaitingLists: true, isVET: false, isTraineeship: false, qualNationalCode: null, qualTitle: null, qualLevel: null, fieldOfEducation: null, reportableHours: 6, currentClassesCount: 0, futureClasseCount: 0, selfPacedclassesCount: 0, unscheduledClasseCount: 0, passedClasseCount: 0, cancelledClassesCount: 0, studentWaitingListCount: 0, modules: [] };
const posts = (calls: { url: string; method: string; body?: unknown }[]) => calls.filter(call => call.method === 'POST' && call.url.startsWith('/a/v1/list/entity/note'));
const at = (path: string, more: object = {}) => { const calls = fakeServer({ single: { enrolment: { '31': enrolment }, course: { '9': course } }, ...more }); render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>); return calls; };

describe('notes on more records', () => {
  it('adds a note against an enrolment', async () => {
    const calls = at('/list/enrolments/31');
    const notes = within(await screen.findByRole('region', { name: 'Notes' }));
    await userEvent.type(await notes.findByLabelText('Add a note'), 'Asked to defer to term 2.');
    await userEvent.click(notes.getByRole('button', { name: 'Add note' }));
    expect((await notes.findByRole('status')).textContent).toBe('Note added.');
    expect(posts(calls).map(call => call.url)).toEqual(['/a/v1/list/entity/note?entityName=Enrolment&entityId=31']);
  });
  it('shows the notes already on a course', async () => {
    at('/list/courses/9', { notes: { 'Course:9': [{ id: 1, message: 'Review content before 2027.', created: '2026-11-02T01:00:00.000Z', createdBy: 'Priya Raman' }] } });
    const notes = within(await screen.findByRole('region', { name: 'Notes' }));
    expect((await notes.findByText('Review content before 2027.'))).toBeTruthy();
  });
});
