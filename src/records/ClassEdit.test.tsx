import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { formProblems } from '../save/EditFields';
import { fakeServer } from '../test-server';
import { CLASS_FIELDS } from './classEdit';

afterEach(() => { vi.unstubAllGlobals(); });

const record = (more: object = {}) => ({
  id: 200, code: '3', courseId: 9, courseCode: 'BAR', courseName: 'Barista Basics', startDateTime: '2027-03-01T23:00:00.000Z', endDateTime: '2027-03-22T02:00:00.000Z',
  type: 'With Sessions', deliveryMode: 'Classroom', fundingSource: 'Domestic full fee paying student', isActive: true, isCancelled: false, isShownOnWeb: true, isTraineeship: false,
  minimumPlaces: 8, maximumPlaces: 12, budgetedPlaces: 10, successAndQueuedEnrolmentsCount: 3, canceledEnrolmentsCount: 1, failedEnrolmentsCount: 0, enrolmentsToProfitLeftCount: 5,
  feeExcludeGST: 120, deposit: null, censusDate: null, nominalHours: null, classroomHours: 9, allOutcomesCount: 0, inProgressOutcomesCount: 0, passOutcomesCount: 0, failedOutcomesCount: 0,
  withdrawnOutcomesCount: 0, otherOutcomesCount: 0, tags: [4, 9], documents: [], customFields: { kept: 'yes' }, vetPurchasingContractID: 'KEPT-AS-SENT', ...more
});
const open = (more: object = {}, rec: object = {}) => { const calls = fakeServer({ classes: { '200': { record: record(rec) } }, ...more }); render(<MemoryRouter initialEntries={['/list/classes/200']}><App /></MemoryRouter>); return calls; };
const places = async () => within((await screen.findByRole('heading', { level: 2, name: 'Places' })).closest('section') as HTMLElement);
const puts = (calls: { method: string; url: string; body?: unknown }[]) => calls.filter(call => call.method === 'PUT' && call.url === '/a/v1/list/entity/courseClass/200');

describe('changing a class', () => {
  it('raises the maximum places and sends everything else back as it came', async () => {
    const calls = open();
    const section = await places();
    fireEvent.click(section.getByRole('button', { name: 'Change' }));
    fireEvent.change(section.getByLabelText('Maximum places'), { target: { value: '16' } });
    expect(section.getByText('Saves Maximum places. Nothing else changes.')).toBeTruthy();
    fireEvent.click(section.getByRole('button', { name: 'Save' }));
    await section.findByRole('status');
    expect(puts(calls)[0]?.body).toEqual({ ...record(), maximumPlaces: 16 });
    expect(section.getByText(/of 16/)).toBeTruthy();
  });
  it('takes a class off the website', async () => {
    const calls = open();
    const section = await places();
    fireEvent.click(section.getByRole('button', { name: 'Change' }));
    fireEvent.change(section.getByLabelText('Shown on the website'), { target: { value: 'no' } });
    fireEvent.click(section.getByRole('button', { name: 'Save' }));
    await section.findByRole('status');
    expect(puts(calls)[0]?.body).toEqual({ ...record(), isShownOnWeb: false });
  });
  it('will not send a maximum below the minimum', async () => {
    const calls = open();
    const section = await places();
    fireEvent.click(section.getByRole('button', { name: 'Change' }));
    fireEvent.change(section.getByLabelText('Maximum places'), { target: { value: '5' } });
    fireEvent.click(section.getByRole('button', { name: 'Save' }));
    expect(section.getByText('Maximum places cannot be less than the minimum.')).toBeTruthy();
    expect(puts(calls)).toHaveLength(0);
  });
  it('checks numbers and the code the way the server does', () => {
    const base = { code: '3', minimumPlaces: '8', maximumPlaces: '12', isShownOnWeb: 'yes', isActive: 'yes' };
    expect(formProblems(CLASS_FIELDS, base)).toEqual({});
    expect(formProblems(CLASS_FIELDS, { ...base, minimumPlaces: '-1' }).minimumPlaces).toBe('Enter a whole number, 0 or more.');
    expect(formProblems(CLASS_FIELDS, { ...base, maximumPlaces: '1.5' }).maximumPlaces).toBe('Enter a whole number, 0 or more.');
    expect(formProblems(CLASS_FIELDS, { ...base, code: '3.' }).code).toContain('starts and ends');
  });
  it('shows the server reason on a refusal', async () => {
    open({ putTrouble: { courseClass: 'The class code must be unique within the course.' } });
    const section = await places();
    fireEvent.click(section.getByRole('button', { name: 'Change' }));
    fireEvent.change(section.getByLabelText(/^Class code/), { target: { value: '4' } });
    fireEvent.click(section.getByRole('button', { name: 'Save' }));
    expect((await section.findByRole('alert')).textContent).toBe('Nothing was saved. The class code must be unique within the course.');
  });
  it('offers no Change on a cancelled class, or to a role that may not change classes', async () => {
    open({}, { isCancelled: true });
    expect((await places()).queryByRole('button', { name: 'Change' })).toBeNull();
  });
  it('offers no Change to a read-only role', async () => {
    open({ readOnly: ['CourseClass'] });
    const section = await places();
    await vi.waitFor(() => expect(section.queryByRole('button', { name: 'Change' })).toBeNull());
  });
});
