import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { fakeServer } from '../test-server';
import { byDay, fortnight, inGroups, timeRange, whereHeld } from './rules';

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
  it('writes a time range and a place', () => {
    expect(timeRange({ start: new Date(2026, 11, 7, 18).toISOString(), end: new Date(2026, 11, 7, 21).toISOString() })).toBe('6:00 pm to 9:00 pm');
    expect(whereHeld({ room: 'Kitchen 2', site: null })).toBe('Kitchen 2');
    expect(inGroups([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
  });
});
