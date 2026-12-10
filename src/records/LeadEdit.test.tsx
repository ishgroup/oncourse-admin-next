import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { fakeServer } from '../test-server';
import { fromText, localStamp, textFor, type EditField } from '../save/EditFields';
import { LEAD_FIELDS, leadWarning } from './leadEdit';

afterEach(() => { vi.unstubAllGlobals(); });

const lead = (more: object = {}) => ({
  id: 7, createdOn: '2026-12-01T02:10:46.000Z', modifiedOn: '2026-12-02T03:00:00.000Z', studentNotes: 'Asked about barista classes for a team.', studentCount: 6, contactId: 31, contactName: 'Jo Marsh',
  estimatedValue: 1200, nextActionOn: '2026-12-10T00:00:17.000Z', status: 'Open', assignToId: 3, assignTo: 'Alex Nguyen',
  relatedSellables: [{ id: 2, name: 'Barista Basics', code: 'BAR', type: 'Course', active: true }], invoices: [], tags: [4], sites: [{ id: 4, name: 'Morwell campus' }], documents: [], customFields: { source: 'Phone' }, ...more
});
const open = (record: object = lead(), more: object = {}) => { const calls = fakeServer({ single: { lead: { '7': record } }, ...more }); render(<MemoryRouter initialEntries={['/list/leads/7']}><App /></MemoryRouter>); return calls; };
const section = async () => within((await screen.findByRole('heading', { level: 2, name: 'Follow-up' })).closest('section') as HTMLElement);
const puts = (calls: { method: string; url: string; body?: unknown }[]) => calls.filter(call => call.method === 'PUT' && call.url === '/a/v1/list/entity/lead/7');
const WHEN: EditField = { key: 'nextActionOn', label: 'Next action', kind: 'datetime' };

describe('a date and time in the shared form', () => {
  it('is shown in local time to the minute and read back as the same moment', () => {
    const shown = localStamp('2026-12-10T00:00:00.000Z');
    expect(shown).toMatch(/^2026-12-\d\dT\d\d:\d\d$/);
    expect(fromText(WHEN, shown)).toBe('2026-12-10T00:00:00.000Z');
  });
  it('is empty when there is none or it cannot be read, and empty goes back as none', () => {
    expect(textFor(WHEN, null)).toBe('');
    expect(localStamp('not a date')).toBe('');
    expect(fromText(WHEN, '')).toBeNull();
  });
});

describe('what a lead save will do beyond what was typed', () => {
  it('warns that an unassigned lead becomes the saver\'s, and says nothing when someone is assigned', () => {
    expect(leadWarning({ assignToId: null })).toBe('Nobody is assigned to this lead. Saving it assigns it to you.');
    expect(leadWarning({ assignToId: 3 })).toBeUndefined();
  });
  it('offers status, students and the next action only', () => {
    expect(LEAD_FIELDS.map(field => field.key)).toEqual(['status', 'studentCount', 'nextActionOn']);
  });
});

describe('changing a lead', () => {
  it('closes a lead, sending the courses of interest, the seconds of the date and the rest back as they came', async () => {
    const calls = open();
    const part = await section();
    fireEvent.click(part.getByRole('button', { name: 'Change' }));
    fireEvent.change(part.getByLabelText('Status'), { target: { value: 'Closed' } });
    expect(part.getByText('Saves Status. Nothing else changes.')).toBeTruthy();
    fireEvent.click(part.getByRole('button', { name: 'Save' }));
    await part.findByRole('status');
    expect(puts(calls)[0]?.body).toEqual({ ...lead(), status: 'Closed' });
    expect(screen.getByText('Closed')).toBeTruthy();
  });
  it('moves the next action to a new time', async () => {
    const calls = open();
    const part = await section();
    fireEvent.click(part.getByRole('button', { name: 'Change' }));
    fireEvent.change(part.getByLabelText(/^Next action/), { target: { value: '2026-12-18T09:30' } });
    fireEvent.click(part.getByRole('button', { name: 'Save' }));
    await part.findByRole('status');
    expect(puts(calls)[0]?.body).toEqual({ ...lead(), nextActionOn: new Date('2026-12-18T09:30').toISOString() });
  });
  it('will not send a lead for no students', async () => {
    const calls = open();
    const part = await section();
    fireEvent.click(part.getByRole('button', { name: 'Change' }));
    fireEvent.change(part.getByLabelText('Students'), { target: { value: '0' } });
    fireEvent.click(part.getByRole('button', { name: 'Save' }));
    expect(part.getByText('Enter a whole number, 1 or more.')).toBeTruthy();
    expect(puts(calls)).toHaveLength(0);
  });
  it('asks first when nobody is assigned, and saves on the second press', async () => {
    const calls = open(lead({ assignToId: null, assignTo: null }));
    const part = await section();
    fireEvent.click(part.getByRole('button', { name: 'Change' }));
    fireEvent.change(part.getByLabelText('Students'), { target: { value: '8' } });
    fireEvent.click(part.getByRole('button', { name: 'Save' }));
    expect(part.getByText('Nobody is assigned to this lead. Saving it assigns it to you.')).toBeTruthy();
    expect(puts(calls)).toHaveLength(0);
    fireEvent.click(part.getByRole('button', { name: 'Save and assign to me' }));
    await part.findByRole('status');
    expect(puts(calls)).toHaveLength(1);
  });
  it('says nothing was saved, with the reason, when the server refuses', async () => {
    open(lead(), { putTrouble: { lead: 'A number of students should be more than zero.' } });
    const part = await section();
    fireEvent.click(part.getByRole('button', { name: 'Change' }));
    fireEvent.change(part.getByLabelText('Students'), { target: { value: '9' } });
    fireEvent.click(part.getByRole('button', { name: 'Save' }));
    expect((await part.findByRole('alert')).textContent).toContain('Nothing was saved. A number of students should be more than zero.');
  });
  it('does not try again when no answer comes back', async () => {
    const calls = open(lead(), { putTrouble: { lead: 'lost' } });
    const part = await section();
    fireEvent.click(part.getByRole('button', { name: 'Change' }));
    fireEvent.change(part.getByLabelText('Status'), { target: { value: 'Closed' } });
    fireEvent.click(part.getByRole('button', { name: 'Save' }));
    await part.findByRole('alert');
    expect(puts(calls)).toHaveLength(1);
  });
  it('offers no Change to a role that may not change leads', async () => {
    open(lead(), { readOnly: ['Lead'] });
    const part = await section();
    await vi.waitFor(() => expect(part.queryByRole('button', { name: 'Change' })).toBeNull());
  });
});
