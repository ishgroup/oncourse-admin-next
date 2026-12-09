import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { fakeServer } from '../test-server';
import { applicationFields, applicationWarning } from './MoreRecordPages';

afterEach(() => { vi.unstubAllGlobals(); });

const application = (more: object = {}) => ({ id: 12, contactId: 7, studentName: 'Sam Lee', courseId: 9, courseName: 'Entry to Care', applicationDate: '2027-02-01', status: 'New', source: 'web', feeOverride: null, enrolBy: null, createdBy: null, reason: null, createdOn: '2027-02-01T01:00:00.000Z', tags: [1], documents: [], customFields: {}, ...more });
const open = (rec: object = {}, more: object = {}) => { const calls = fakeServer({ single: { application: { '12': application(rec) } }, ...more }); render(<MemoryRouter initialEntries={['/list/applications/12']}><App /></MemoryRouter>); return calls; };
const offer = async () => within((await screen.findByRole('heading', { level: 2, name: 'The offer' })).closest('section') as HTMLElement);
const puts = (calls: { method: string; url: string; body?: unknown }[]) => calls.filter(call => call.method === 'PUT' && call.url === '/a/v1/list/entity/application/12');

describe('changing an application', () => {
  it('asks before an offer is sent: the first press warns, the second saves', async () => {
    const calls = open();
    const section = await offer();
    fireEvent.click(section.getByRole('button', { name: 'Change' }));
    fireEvent.change(section.getByLabelText('Status'), { target: { value: 'Offered' } });
    fireEvent.change(section.getByLabelText(/^Enrol by/), { target: { value: '2027-03-01' } });
    fireEvent.click(section.getByRole('button', { name: 'Save' }));
    expect(section.getByRole('alert').textContent).toContain('emails Sam Lee an offer of a place');
    expect(puts(calls)).toHaveLength(0);
    fireEvent.click(section.getByRole('button', { name: 'Save and send' }));
    await section.findByRole('status');
    expect(puts(calls)[0]?.body).toEqual({ ...application(), status: 'Offered', enrolBy: '2027-03-01' });
    expect(screen.getByText('Offered, waiting for the student')).toBeTruthy();
  });
  it('asks again if the choice changes after the warning', async () => {
    const calls = open();
    const section = await offer();
    fireEvent.click(section.getByRole('button', { name: 'Change' }));
    fireEvent.change(section.getByLabelText('Status'), { target: { value: 'Offered' } });
    fireEvent.click(section.getByRole('button', { name: 'Save' }));
    fireEvent.change(section.getByLabelText('Status'), { target: { value: 'Rejected' } });
    expect(section.queryByRole('alert')).toBeNull();
    fireEvent.click(section.getByRole('button', { name: 'Save' }));
    expect(section.getByRole('alert').textContent).toContain('was not successful');
    expect(puts(calls)).toHaveLength(0);
  });
  it('saves a reason or a withdrawal with no warning, since nothing is sent', async () => {
    const calls = open();
    const section = await offer();
    fireEvent.click(section.getByRole('button', { name: 'Change' }));
    fireEvent.change(section.getByLabelText('Status'), { target: { value: 'Withdrawn' } });
    fireEvent.change(section.getByLabelText(/^Reason/), { target: { value: 'Moved interstate.' } });
    fireEvent.click(section.getByRole('button', { name: 'Save' }));
    await section.findByRole('status');
    expect(puts(calls)[0]?.body).toEqual({ ...application(), status: 'Withdrawn', reason: 'Moved interstate.' });
  });
  it('does not offer a status change on an accepted application, or "Accepted" as a choice', async () => {
    open({ status: 'Accepted' });
    const section = await offer();
    fireEvent.click(section.getByRole('button', { name: 'Change' }));
    expect(section.queryByLabelText('Status')).toBeNull();
    expect(section.getByText(/its status can no longer change/)).toBeTruthy();
    expect(applicationFields('New')[0]?.options?.map(option => option.value)).toEqual(['New', 'In progress', 'Offered', 'Rejected', 'Withdrawn']);
  });
  it('warns only for the two statuses that send a decision', () => {
    expect(applicationWarning({ status: 'Offered' }, null)).toContain('emails the student an offer');
    expect(applicationWarning({ status: 'Rejected' }, 'Sam Lee')).toContain('Sam Lee');
    expect(applicationWarning({ status: 'Withdrawn' }, 'Sam Lee')).toBeUndefined();
    expect(applicationWarning({ reason: 'x' }, 'Sam Lee')).toBeUndefined();
  });
  it('shows the server reason on a refusal', async () => {
    open({}, { putTrouble: { application: 'Cannot change status for accepted applications.' } });
    const section = await offer();
    fireEvent.click(section.getByRole('button', { name: 'Change' }));
    fireEvent.change(section.getByLabelText('Status'), { target: { value: 'Withdrawn' } });
    fireEvent.click(section.getByRole('button', { name: 'Save' }));
    expect((await section.findByRole('alert')).textContent).toBe('Nothing was saved. Cannot change status for accepted applications.');
  });
});
