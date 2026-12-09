import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { fakeServer } from '../test-server';
import { gaps, inGroups, needsCover, nowCue, rollState, timeRange, week, weekColumns, whereHeld } from './rules';

afterEach(() => { vi.unstubAllGlobals(); });

const now0 = new Date();
const todayIdx = (now0.getDay() + 6) % 7;
const at = (days: number, hour: number) => new Date(now0.getFullYear(), now0.getMonth(), now0.getDate() + days, hour).toISOString();
const session = (id: number, days: number, hour: number, more: object = {}) => ({ id, start: at(days, hour), end: at(days, hour + 3), name: 'Barista Basics', code: 'BAR-3', room: 'Kitchen 2', site: 'Main campus', tutors: ['Rosa Example'], classId: 200, ...more });
// Another weekday of this week, and a day of next week.
const other = (todayIdx === 0 ? 1 : 0) - todayIdx;
const sessions = [session(1, 0, 18), session(2, other, 9, { name: 'First Aid', code: 'FA-14', classId: 203, room: null, site: null, tutors: [] }), session(3, 7 - todayIdx + 2, 9, { name: 'Later class', code: 'LAT-1', classId: 204 })];
const open = (more: object = {}, at = '/timetable') => { const calls = fakeServer({ sessions, ...more }); render(<MemoryRouter initialEntries={[at]}><App /></MemoryRouter>); return calls; };
const card = (name: string) => screen.findByRole('button', { name: new RegExp(name) });

describe('timetable', () => {
  it('shows the week in day columns, with today marked', async () => {
    open();
    expect(await screen.findByRole('heading', { level: 1 })).toBeTruthy();
    await card('Barista Basics');
    const today = screen.getByRole('region', { name: (new Intl.DateTimeFormat('en-AU', { weekday: 'long', day: 'numeric', month: 'long' })).format(now0) });
    expect(within(today).getByRole('heading', { level: 3 }).textContent).toContain('today');
    expect(within(today).getByRole('button', { name: /Barista Basics/ }).textContent).toContain('Kitchen 2 · Rosa Example');
    expect(screen.queryByText('Later class')).toBeNull();
    expect(screen.getByText(/^Week of /)).toBeTruthy();
    expect(screen.getAllByRole('region').length).toBeGreaterThanOrEqual(5);
  });

  it('marks a session with no room or tutor, and filters to them', async () => {
    open();
    const gap = await card('First Aid');
    expect(gap.className).toContain('oc-ses--gap');
    expect(gap.textContent).toContain('No room · No tutor');
    await userEvent.click(screen.getByRole('button', { name: 'Needs a room or tutor (1)' }));
    expect(screen.queryByRole('button', { name: /Barista Basics/ })).toBeNull();
    expect(await card('First Aid')).toBeTruthy();
  });

  it('opens a session beside the week, with its class, how full it is and its roll', async () => {
    const early = session(9, 0, 0, { classId: 205, name: 'Early class', code: 'EAR-1' });
    const record = (id: number, enrolled: number) => ({ id, code: '1', courseCode: 'X', courseName: 'X', successAndQueuedEnrolmentsCount: enrolled, maximumPlaces: 12, minimumPlaces: 6, isCancelled: false });
    open({ sessions: [early, ...sessions], classes: {
      '205': { record: record(205, 2), attendance: [{ id: 1, sessionId: 9, contactId: 70, contactName: 'A', attendanceType: 'Unmarked', note: null }, { id: 2, sessionId: 9, contactId: 71, contactName: 'B', attendanceType: 'Unmarked', note: null }] }
    } }, '/timetable?open=9');
    const panel = await screen.findByRole('region', { name: 'Early class' });
    expect(await within(panel).findByText('Roll not marked')).toBeTruthy();
    expect(await within(panel).findByText(/2 of 12/)).toBeTruthy();
    expect(within(panel).getByRole('link', { name: 'Mark the roll' }).getAttribute('href')).toBe('/roll/205/9');
    expect(within(panel).getByRole('link', { name: 'Open the class' }).getAttribute('href')).toBe('/list/classes/205');
  });

  it('marks Timetable in the menu while the timetable is open', async () => {
    open();
    await card('Barista Basics');
    expect(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', { name: 'Timetable' }).getAttribute('aria-current')).toBe('page');
  });

  it('moves a week at a time and comes back to this week', async () => {
    const calls = open();
    await card('Barista Basics');
    await userEvent.click(screen.getByRole('button', { name: 'Later' }));
    expect(await card('Later class')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Barista Basics/ })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'This week' }));
    expect(await card('Barista Basics')).toBeTruthy();
    // The detail is asked for by id only, never with anything typed.
    expect(calls.filter(call => call.url.includes('/timetable/session?ids=')).every(call => /ids=[\d,]+$/.test(call.url))).toBe(true);
  });

  it('says when nothing is timetabled', async () => {
    open({ sessions: [] });
    expect(await screen.findByText('No sessions are timetabled this week.')).toBeTruthy();
  });

  it('is reached from Delivery, marked as a new screen', async () => {
    fakeServer({ sessions });
    render(<MemoryRouter initialEntries={['/area/delivery']}><App /></MemoryRouter>);
    expect((await screen.findByRole('link', { name: /^Timetable\s*New screen$/ })).getAttribute('href')).toBe('/timetable');
  });
});

describe('timetable rules', () => {
  it('spans Monday to Sunday of the week, moved by whole weeks', () => {
    const range = week(new Date(2026, 11, 9, 17, 30), 0);
    expect(range.from).toEqual(new Date(2026, 11, 7));
    expect(range.to).toEqual(new Date(2026, 11, 14));
    expect(range.label).toBe('Week of 7 Dec 2026');
    expect(week(new Date(2026, 11, 13), -1).from).toEqual(new Date(2026, 10, 30));
  });
  it('shows five weekday columns, and a weekend day only when something is on', () => {
    const now = new Date(2026, 11, 9, 8);
    const on = (id: number, day: number, hour: number) => ({ ...session(id, 0, 0), start: new Date(2026, 11, day, hour).toISOString() });
    const columns = weekColumns(new Date(2026, 11, 7), [on(1, 9, 18), on(2, 9, 9), on(3, 12, 10)], now);
    expect(columns.map(column => column.title)).toEqual(['Mon 7', 'Tue 8', 'Wed 9', 'Thu 10', 'Fri 11', 'Sat 12']);
    expect(columns[2]?.sessions.map(item => item.id)).toEqual([2, 1]);
    expect(columns.filter(column => column.today).map(column => column.title)).toEqual(['Wed 9']);
    expect(needsCover({ room: null, site: null, tutors: ['A'] })).toBe(true);
  });
  it('places a session of today against the clock and says nothing about other days', () => {
    const now = new Date(2026, 11, 7, 9, 30);
    const on = (startHour: number, endHour: number, day = 7) => ({ start: new Date(2026, 11, day, startHour).toISOString(), end: new Date(2026, 11, day, endHour).toISOString() });
    expect(nowCue(on(9, 12), now)).toEqual({ text: 'On now', tone: 'ok' });
    expect(nowCue(on(11, 15), now)).toEqual({ text: 'Starts in 1 h 30 min', tone: 'plain' });
    expect(nowCue(on(10, 12), now)?.text).toBe('Starts in 30 min');
    expect(nowCue(on(7, 9), now)?.text).toBe('Finished');
    expect(nowCue(on(9, 12, 8), now)).toBeUndefined();
  });
  it('reads the roll only for a session that has started and has students', () => {
    const now = new Date(2026, 11, 7, 12);
    const held = { id: 1, start: new Date(2026, 11, 7, 9).toISOString() };
    const mark = (attendanceType: string) => ({ sessionId: 1, attendanceType });
    expect(rollState(held, [mark('Unmarked'), mark('Unmarked')], now)).toEqual({ text: 'Roll not marked', tone: 'warn' });
    expect(rollState(held, [mark('Attended'), mark('Unmarked')], now)?.text).toBe('Roll part marked: 1 of 2');
    expect(rollState(held, [mark('Attended'), mark('Partial'), mark('Absent with reason')], now)).toEqual({ text: 'Roll marked: 2 of 3 here', tone: 'ok' });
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
