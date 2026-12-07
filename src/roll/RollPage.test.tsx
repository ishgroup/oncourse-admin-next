import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { fakeServer } from '../test-server';
import { changed, missingReasons, toSave } from './rules';

afterEach(() => { vi.unstubAllGlobals(); });

const at = (hour: number) => { const now = new Date(); return new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, hour).toISOString(); };
const line = (id: number, sessionId: number, contactId: number, contactName: string, attendanceType = 'Unmarked', more: object = {}) => ({ id, sessionId, contactId, contactName, attendanceType, note: null, attendedFrom: null, attendedUntil: null, ...more });
const record = { id: 200, code: '3', courseCode: 'BAR', courseName: 'Barista Basics', successAndQueuedEnrolmentsCount: 3, maximumPlaces: 12, minimumPlaces: 2, isCancelled: false };
const sessions = [{ id: 11, name: null, start: at(9), end: at(12), room: 'Kitchen 2', site: 'Main campus', tutors: ['Rosa Example'] }, { id: 12, name: null, start: at(13), end: at(15), room: null, site: null, tutors: [] }];
const fresh = () => [line(1, 11, 70, 'Sam Lee'), line(2, 11, 71, 'Kim Tran'), line(3, 11, 72, 'Ari Cole'), line(4, 12, 70, 'Sam Lee', 'Attended')];
const open = (more: object = {}, attendance: object[] = fresh()) => { const calls = fakeServer({ classes: { '200': { record, sessions, attendance } }, ...more }); render(<MemoryRouter initialEntries={['/roll/200/11']}><App /></MemoryRouter>); return calls; };
const saves = (calls: { url: string; method: string; body?: unknown }[]) => calls.filter(call => call.url === '/a/v1/list/entity/courseClass/attendance/student/200' && call.method === 'POST');
const row = async (name: string) => within((await screen.findByRole('group', { name })));

describe('marking a roll', () => {
  it('shows the students of that session only, with nothing chosen for an unmarked roll', async () => {
    open();
    expect(await screen.findByRole('heading', { level: 1, name: 'Roll: Barista Basics' })).toBeTruthy();
    await screen.findByRole('group', { name: 'Sam Lee' });
    expect([...document.querySelectorAll('.roll-lines legend')].map(legend => legend.textContent)).toEqual(['Ari Cole', 'Kim Tran', 'Sam Lee']);
    expect(screen.getAllByRole('radio').some(radio => (radio as HTMLInputElement).checked)).toBe(false);
    expect(screen.getByText(/not marked/).textContent).toBe('0 here · 0 absent · 3 not marked');
    expect((screen.getByRole('button', { name: 'Nothing to save' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('marks the whole class here in one step, then one absence, and sends only those lines, whole', async () => {
    const calls = open();
    await userEvent.click(await screen.findByRole('button', { name: 'Mark the whole class as here' }));
    await userEvent.click((await row('Kim Tran')).getByRole('radio', { name: 'Absent' }));
    expect(saves(calls)).toHaveLength(0);
    await userEvent.click(screen.getByRole('button', { name: 'Save 3 marks' }));
    expect((await screen.findByRole('status')).textContent).toBe('Saved. 3 marks were recorded.');
    expect(saves(calls).map(call => call.body)).toEqual([[
      { id: 3, sessionId: 11, contactId: 72, contactName: 'Ari Cole', attendanceType: 'Attended', note: null, attendedFrom: null, attendedUntil: null },
      { id: 2, sessionId: 11, contactId: 71, contactName: 'Kim Tran', attendanceType: 'Absent without reason', note: null, attendedFrom: null, attendedUntil: null },
      { id: 1, sessionId: 11, contactId: 70, contactName: 'Sam Lee', attendanceType: 'Attended', note: null, attendedFrom: null, attendedUntil: null }
    ]]);
    await vi.waitFor(() => expect(document.querySelector('.roll-tally')?.textContent).toBe('2 here · 1 absent · 0 not marked'));
  });

  it('asks for the reason before sending an absence with a reason', async () => {
    const calls = open();
    await userEvent.click((await row('Sam Lee')).getByRole('radio', { name: 'Absent with reason' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save 1 mark' }));
    expect(screen.getByText('Write the reason, or choose Absent.')).toBeTruthy();
    expect(saves(calls)).toHaveLength(0);
    await userEvent.type(screen.getByLabelText('Reason for Sam Lee'), 'Unwell, phoned ahead');
    await userEvent.click(screen.getByRole('button', { name: 'Save 1 mark' }));
    await screen.findByRole('status');
    expect((saves(calls)[0]?.body as { note: string }[])[0]?.note).toBe('Unwell, phoned ahead');
  });

  it('leaves a part attendance alone unless it is replaced', async () => {
    const calls = open({}, [line(1, 11, 70, 'Sam Lee', 'Partial', { attendedFrom: at(9), attendedUntil: at(10) }), line(2, 11, 71, 'Kim Tran')]);
    expect((await row('Sam Lee')).getByText(/Marked as part attendance/)).toBeTruthy();
    await userEvent.click((await row('Kim Tran')).getByRole('radio', { name: 'Here' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save 1 mark' }));
    await screen.findByRole('status');
    expect((saves(calls)[0]?.body as { id: number }[]).map(item => item.id)).toEqual([2]);
  });

  it('says nothing was saved when the role may not mark rolls, and keeps what was chosen', async () => {
    open({ readOnly: ['CourseClass'] });
    await userEvent.click((await row('Sam Lee')).getByRole('radio', { name: 'Here' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save 1 mark' }));
    expect((await screen.findByRole('alert')).textContent).toContain('Nothing was saved. Sorry, you have no permissions to edit student attendance');
    expect(((await row('Sam Lee')).getByRole('radio', { name: 'Here' }) as HTMLInputElement).checked).toBe(true);
  });

  it('does not claim either way when no answer comes back', async () => {
    open({ rollFails: true });
    await userEvent.click((await row('Sam Lee')).getByRole('radio', { name: 'Here' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save 1 mark' }));
    expect((await screen.findByRole('alert')).textContent).toContain('it is not known whether the roll was saved');
  });

  it('is one link from a class, session by session', async () => {
    fakeServer({ classes: { '200': { record, sessions, attendance: fresh() } } });
    render(<MemoryRouter initialEntries={['/list/classes/200']}><App /></MemoryRouter>);
    const links = await screen.findAllByRole('link', { name: /^Roll/ });
    expect(links.map(link => link.getAttribute('href'))).toEqual(['/roll/200/11', '/roll/200/12']);
  });
});

describe('roll rules', () => {
  const held = [line(1, 11, 70, 'Sam Lee', 'Attended', { note: 'x' }), line(2, 11, 71, 'Kim Tran')];
  it('counts a line as changed only when its mark or note differs', () => {
    expect(changed(held, {})).toEqual([]);
    expect(changed(held, { 1: { type: 'Attended', note: ' x ' } })).toEqual([]);
    expect(changed(held, { 2: { type: 'Attended' } }).map(item => item.id)).toEqual([2]);
  });
  it('catches a reason that is only spaces, and drops times from anything but a part attendance', () => {
    expect(missingReasons(held, { 2: { type: 'Absent with reason', note: '  ' } }).map(item => item.id)).toEqual([2]);
    const part = [line(5, 11, 70, 'Sam Lee', 'Partial', { attendedFrom: 'a', attendedUntil: 'b' })];
    expect(toSave(part, { 5: { type: 'Attended' } })[0]).toMatchObject({ attendanceType: 'Attended', attendedFrom: null, attendedUntil: null });
    expect(toSave(part, { 5: { note: 'late' } })[0]).toMatchObject({ attendanceType: 'Partial', attendedFrom: 'a', attendedUntil: 'b', note: 'late' });
  });
});
