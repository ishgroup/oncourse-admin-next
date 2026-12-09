import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { fakeServer } from '../test-server';

afterEach(() => { vi.unstubAllGlobals(); });

const waiting = () => ({ id: 8, contactId: 7, studentName: 'Sam Lee', courseId: 9, courseName: 'Barista Basics', studentCount: 1, studentNotes: 'Evenings only please', privateNotes: null, createdOn: '2026-11-20T01:00:00.000Z', sites: [{ id: 4 }], tags: [3], customFields: {} });
const open = (more: object = {}) => { const calls = fakeServer({ single: { waitingList: { '8': waiting() } }, ...more }); render(<MemoryRouter initialEntries={['/list/waitingLists/8']}><App /></MemoryRouter>); return calls; };
const request = async () => within((await screen.findByRole('heading', { level: 2, name: 'The request' })).closest('section') as HTMLElement);
const puts = (calls: { method: string; url: string; body?: unknown }[]) => calls.filter(call => call.method === 'PUT' && call.url === '/a/v1/list/entity/waitingList/8');

describe('changing a waiting list entry', () => {
  it('saves the places wanted and a staff note, and leaves the student words alone', async () => {
    const calls = open();
    const section = await request();
    fireEvent.click(section.getByRole('button', { name: 'Change' }));
    fireEvent.change(section.getByLabelText('Places wanted'), { target: { value: '2' } });
    fireEvent.change(section.getByLabelText(/^Staff notes/), { target: { value: 'Rang 9 Dec, wants February.' } });
    fireEvent.click(section.getByRole('button', { name: 'Save' }));
    await section.findByRole('status');
    expect(puts(calls)[0]?.body).toEqual({ ...waiting(), studentCount: 2, privateNotes: 'Rang 9 Dec, wants February.' });
    expect(section.getByText('Rang 9 Dec, wants February.')).toBeTruthy();
    expect(screen.getByText('Evenings only please')).toBeTruthy();
  });
  it('will not send zero places', async () => {
    const calls = open();
    const section = await request();
    fireEvent.click(section.getByRole('button', { name: 'Change' }));
    fireEvent.change(section.getByLabelText('Places wanted'), { target: { value: '0' } });
    fireEvent.click(section.getByRole('button', { name: 'Save' }));
    expect(section.getByText('Enter a whole number, 1 or more.')).toBeTruthy();
    expect(puts(calls)).toHaveLength(0);
  });
  it('says the outcome is unknown when no answer comes', async () => {
    open({ putTrouble: { waitingList: 'lost' } });
    const section = await request();
    fireEvent.click(section.getByRole('button', { name: 'Change' }));
    fireEvent.change(section.getByLabelText('Places wanted'), { target: { value: '3' } });
    fireEvent.click(section.getByRole('button', { name: 'Save' }));
    expect((await section.findByRole('alert')).textContent).toContain('it is not known whether the waiting list details were saved');
  });
  it('offers no Change to a role that may not change waiting lists', async () => {
    open({ readOnly: ['WaitingList'] });
    const section = await request();
    await vi.waitFor(() => expect(section.queryByRole('button', { name: 'Change' })).toBeNull());
  });
});
