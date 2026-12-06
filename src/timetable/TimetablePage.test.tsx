import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { fakeServer } from '../test-server';
import { byDay, fortnight, gaps, inGroups, nowCue, rollState, timeRange, whereHeld } from './rules';

afterEach(() => { vi.unstubAllGlobals(); });

const at = (days: number, hour: number) => { const now = new Date(); return new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, hour).toISOString(); };
const session = (id: number, days: number, hour: number, more: object = {}) => ({ id, start: at(days, hour), end: at(days, hour + 3), name: 'Barista Basics', code: 'BAR-3', room: 'Kitchen 2', site: 'Main campus', tutors: ['Rosa Example'], classId: 200, ...more });
const sessions = [session(1, 0, 18), session(2, 3, 9, { name: 'First Aid', code: 'FA-14', classId: 203, room: null, site: null, tutors: [] }), session(3, 16, 9, { name: 'Later class', code: 'LAT-1', classId: 204 })];
const open = (more: object = {}) => { const calls = fakeServer({ sessions, ...more }); render(<MemoryRouter initialEntries={['/timetable']}><App /></MemoryRouter>); return calls; };

describe('timetable', () => {
  it('shows two weeks of sessions by day, with today marked and each class one link away', async () => {
    open();
    expect(await screen.findByRole('heading', { level: 1, name: 'Timetable' })).toBeTruthy();
    const days = await screen.findAllByRole('region');
    expect(days).toHaveLength(2);
    expect(within(days[0]!).getByText('Today')).toBeTruthy();
    expect(within(days[0]!).getByRole('link', { name: 'Barista Basics' }).getAttribute('href')).toBe('/list/classes/200');
    expect(days[0]!.textContent).toContain('Kitchen 2, Main campus');
    expect(screen.queryByText('Later class')).toBeNull();
    expect(screen.getByText(/2 sessions in these two weeks/)).toBeTruthy();
  });

  it('says plainly when a session has no room or tutor', async () => {
    open();
    const second = (await screen.findAllByRole('region'))[1]!;
    expect(second.textContent).toContain('No room set');
    expect(second.textContent).toContain('No tutor set');
  });

  it('flags a missing room or tutor on the row and counts them at the top', async () => {
    open();
    const second = (await screen.findAllByRole('region'))[1]!;
    expect(within(second).getByText('No room set').className).toContain('mark-attention');
    expect(screen.getByText('1 session needs a room or a tutor in these two weeks.')).toBeTruthy();
  });

  it('says how full each class is, and whether the roll of a session that has started is marked', async () => {
    const early = session(9, 0, 0, { classId: 205, name: 'Early class', code: 'EAR-1' });
    const record = (id: number, enrolled: number) => ({ id, code: '1', courseCode: 'X', courseName: 'X', successAndQueuedEnrolmentsCount: enrolled, maximumPlaces: 12, minimumPlaces: 6, isCancelled: false });
    open({ sessions: [early, ...sessions], classes: {
      '200': { record: record(200, 12) },
      '205': { record: record(205, 2), attendance: [{ id: 1, sessionId: 9, contactId: 70, contactName: 'A', attendanceType: 'Unmarked', note: null }, { id: 2, sessionId: 9, contactId: 71, contactName: 'B', attendanceType: 'Unmarked', note: null }] }
    } });
    const today = (await screen.findAllByRole('region'))[0]!;
    expect(await within(today).findByText('Roll not marked')).toBeTruthy();
    expect(await within(today).findByText('Full')).toBeTruthy();
    expect(within(today).getByText('4 more needed to reach the minimum of 6')).toBeTruthy();
    expect(within(today).getByRole('heading', { level: 2 }).textContent).toContain('2 sessions');
  });

  it('shows the column headings once and keeps them for a screen reader on every day', async () => {
    open();
    const days = await screen.findAllByRole('region');
    expect(days.map(day => within(day).getAllByRole('columnheader').map(cell => cell.textContent))).toEqual(Array(2).fill(['Time', 'Class', 'Enrolled', 'Where', 'Tutors']));
    expect(days.map(day => day.querySelector('thead')?.className ?? '')).toEqual(['', 'visually-hidden']);
  });

  it('marks Delivery in the menu while the timetable is open', async () => {
    open();
    await screen.findAllByRole('region');
    expect(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', { name: 'Delivery' }).getAttribute('aria-current')).toBe('true');
  });

  it('moves a fortnight at a time and comes back to today', async () => {
    const calls = open();
    await screen.findAllByRole('region');
    await userEvent.click(screen.getByRole('button', { name: 'Later' }));
    expect(await screen.findByRole('link', { name: 'Later class' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Barista Basics' })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'From today' }));
    expect(await screen.findByRole('link', { name: 'Barista Basics' })).toBeTruthy();
    // The detail is asked for by id only, never with anything typed.
    expect(calls.filter(call => call.url.includes('/timetable/session?ids=')).every(call => /ids=[\d,]+$/.test(call.url))).toBe(true);
  });

  it('says when nothing is timetabled', async () => {
    open({ sessions: [] });
    expect(await screen.findByText('No sessions are timetabled in these two weeks.')).toBeTruthy();
  });

  it('is reached from Delivery, marked as a new screen', async () => {
    fakeServer({ sessions });
    render(<MemoryRouter initialEntries={['/area/delivery']}><App /></MemoryRouter>);
    expect((await screen.findByRole('link', { name: /^Timetable\s*New screen$/ })).getAttribute('href')).toBe('/timetable');
  });
});

describe('timetable rules', () => {
  it('spans fourteen days from the start of today', () => {
    const range = fortnight(new Date(2026, 11, 5, 17, 30), 0);
    expect(range.from).toEqual(new Date(2026, 11, 5));
    expect(range.to).toEqual(new Date(2026, 11, 19));
    expect(range.label).toBe('Sat, 5 Dec to Fri, 18 Dec');
    expect(fortnight(new Date(2026, 11, 5), -1).from).toEqual(new Date(2026, 10, 21));
  });
  it('gathers sessions under their day in time order', () => {
    const days = byDay([session(2, 1, 9), session(1, 0, 18), session(3, 0, 9)], new Date());
    expect(days.map(day => day.sessions.map(item => item.id))).toEqual([[3, 1], [2]]);
    expect(days[0]?.today).toBe(true);
  });
  it('places a session of today against the clock and says nothing about other days', () => {
    const now = new Date(2026, 11, 7, 9, 30);
    const on = (startHour: number, endHour: number, day = 7) => ({ start: new Date(2026, 11, day, startHour).toISOString(), end: new Date(2026, 11, day, endHour).toISOString() });
    expect(nowCue(on(9, 12), now)).toEqual({ text: 'On now', tone: 'success' });
    expect(nowCue(on(11, 15), now)).toEqual({ text: 'Starts in 1 h 30 min', tone: 'plain' });
    expect(nowCue(on(10, 12), now)?.text).toBe('Starts in 30 min');
    expect(nowCue(on(7, 9), now)?.text).toBe('Finished');
    expect(nowCue(on(9, 12, 8), now)).toBeUndefined();
  });
  it('reads the roll only for a session that has started and has students', () => {
    const now = new Date(2026, 11, 7, 12);
    const held = { id: 1, start: new Date(2026, 11, 7, 9).toISOString() };
    const mark = (attendanceType: string) => ({ sessionId: 1, attendanceType });
    expect(rollState(held, [mark('Unmarked'), mark('Unmarked')], now)).toEqual({ text: 'Roll not marked', tone: 'attention' });
    expect(rollState(held, [mark('Attended'), mark('Unmarked')], now)?.text).toBe('Roll part marked: 1 of 2');
    expect(rollState(held, [mark('Attended'), mark('Partial'), mark('Absent with reason')], now)).toEqual({ text: 'Roll marked: 2 of 3 here', tone: 'success' });
    expect(rollState(held, [], now)).toBeUndefined();
    expect(rollState(held, undefined, now)).toBeUndefined();
    expect(rollState({ id: 1, start: new Date(2026, 11, 7, 14).toISOString() }, [mark('Unmarked')], now)).toBeUndefined();
    expect(gaps([session(1, 0, 9), session(2, 0, 9, { tutors: [] }), session(3, 0, 9, { room: null, site: null })])).toBe(2);
  });
  it('writes a time range and a place', () => {
    expect(timeRange({ start: new Date(2026, 11, 7, 18).toISOString(), end: new Date(2026, 11, 7, 21).toISOString() })).toBe('6:00 pm to 9:00 pm');
    expect(whereHeld({ room: 'Kitchen 2', site: null })).toBe('Kitchen 2');
    expect(inGroups([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
  });
});
