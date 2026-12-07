import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { fakeServer } from '../test-server';

afterEach(() => { vi.unstubAllGlobals(); });

const contact = { id: 7, isCompany: false, firstName: 'Sam', lastName: 'Lee', middleName: null, email: 'sam@example.test', mobilePhone: null, homePhone: null, workPhone: null, street: null, suburb: null, state: null, postcode: null, birthDate: null, allowEmail: true, allowSms: false, allowPost: true, student: null, tutor: null, financialData: [] };
const held = () => ({ 'Contact:7': [
  { id: 1, message: 'Phoned about a credit. /n Will call back Friday.', created: '2026-11-02T01:00:00.000Z', createdBy: 'Priya Raman' },
  { id: 2, message: 'Unwell, cannot attend week 3.', created: '2026-11-20T01:00:00.000Z', createdBy: 'Alex Nguyen' }
] });
const open = (more: object = {}) => { const calls = fakeServer({ single: { contact: { '7': contact } }, notes: held(), ...more }); render(<MemoryRouter initialEntries={['/list/contacts/7']}><App /></MemoryRouter>); return calls; };
const posts = (calls: { url: string; method: string; body?: unknown }[]) => calls.filter(call => call.method === 'POST' && call.url.startsWith('/a/v1/list/entity/note'));
const section = async () => within(await screen.findByRole('region', { name: 'Notes' }));

describe('notes on a person', () => {
  it('shows what staff have written, newest first, with who and when', async () => {
    open();
    const notes = await section();
    const items = await notes.findAllByRole('listitem');
    expect(items.map(item => item.querySelector('.note-text')?.textContent)).toEqual(['Unwell, cannot attend week 3.', 'Phoned about a credit.\nWill call back Friday.']);
    expect(items[0]?.querySelector('.note-by')?.textContent).toContain('Alex Nguyen');
  });

  it('adds a note against this person and shows it once the server holds it', async () => {
    const calls = open();
    const notes = await section();
    await userEvent.type(await notes.findByLabelText('Add a note'), '  Asked to move to the Tuesday class.  ');
    await userEvent.click(notes.getByRole('button', { name: 'Add note' }));
    expect((await notes.findByRole('status')).textContent).toBe('Note added.');
    expect(posts(calls).map(call => [call.url, call.body])).toEqual([['/a/v1/list/entity/note?entityName=Contact&entityId=7', { message: 'Asked to move to the Tuesday class.', entityName: 'Contact', entityId: 7 }]]);
    expect((await notes.findAllByRole('listitem'))[0]?.querySelector('.note-text')?.textContent).toBe('Asked to move to the Tuesday class.');
    expect((notes.getByLabelText('Add a note') as HTMLTextAreaElement).value).toBe('');
  });

  it('does not take the server’s word for it: a note that does not appear is reported, and the text is kept', async () => {
    open({ notesTrouble: 'lost' });
    const notes = await section();
    await userEvent.type(await notes.findByLabelText('Add a note'), 'Refund requested.');
    await userEvent.click(notes.getByRole('button', { name: 'Add note' }));
    expect((await notes.findByRole('alert')).textContent).toContain('it may not have been saved');
    expect((notes.getByLabelText('Add a note') as HTMLTextAreaElement).value).toBe('Refund requested.');
    expect(await notes.findAllByRole('listitem')).toHaveLength(2);
  });

  it('sends nothing for an empty note, and says so when the role may not write notes', async () => {
    const calls = open({ notesTrouble: 'forbidden' });
    const notes = await section();
    await userEvent.click(await notes.findByRole('button', { name: 'Add note' }));
    expect(notes.getByText('Write the note first.')).toBeTruthy();
    expect(posts(calls)).toHaveLength(0);
    await userEvent.type(notes.getByLabelText('Add a note'), 'A note.');
    await userEvent.click(notes.getByRole('button', { name: 'Add note' }));
    expect((await notes.findByRole('alert')).textContent).toBe('Nothing was saved. Your role does not include writing notes here.');
  });
});
