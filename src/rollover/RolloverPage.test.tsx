import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { fakeServer } from '../test-server';
import { closures, dateOnly, findings, moved, sourceSearch, weekShift, type Slot } from './rules';

afterEach(() => { vi.unstubAllGlobals(); });

const at = (year: number, month: number, day: number, hour: number) => new Date(year, month - 1, day, hour).toISOString();
const sourcePath = `/list/plain?entity=CourseClass&columns=course.name,uniqueCode,startDateTime,validEnrolmentCount,maximumPlaces,isCancelled&search=${encodeURIComponent(sourceSearch('2026-02-02', '2026-03-31', ''))}&pageSize=301&sortings=startDateTime&ascending=true`;
const rows = [
  { id: '200', values: ['Barista Basics', 'BAR-3', at(2026, 2, 3, 18), '12', '12', 'false'] },
  { id: '201', values: ['First Aid', 'FA-1', at(2026, 2, 4, 9), '5', '16', 'false'] },
  { id: '202', values: ['Pottery', 'POT-1', at(2026, 2, 5, 18), '0', '10', 'true'] }
];
// Barista: two Tuesday evenings in Kitchen 2 with Rosa. First Aid: one Wednesday, also with Rosa at a time that overlaps nothing.
const classes = {
  '200': { record: {}, sessions: [{ id: 1, name: null, start: at(2026, 2, 3, 18), end: at(2026, 2, 3, 21), room: 'Kitchen 2', site: 'Main', tutors: ['Rosa Example'] }, { id: 2, name: null, start: at(2026, 2, 10, 18), end: at(2026, 2, 10, 21), room: 'Kitchen 2', site: 'Main', tutors: ['Rosa Example'] }] },
  '201': { record: {}, sessions: [{ id: 3, name: null, start: at(2026, 2, 4, 9), end: at(2026, 2, 4, 16), room: 'Room 1', site: 'Main', tutors: ['Dev Example'] }] }
};
// 52 weeks later Barista lands on Tue 2 and Tue 9 Feb 2027. The 9th is a holiday; Kitchen 2 is already booked on the 2nd.
const holidays = [{ description: 'Staff day', startDate: '2027-02-09', endDate: '2027-02-09', repeat: 'none' }];
const existing = [{ id: 900, start: at(2027, 2, 2, 19), end: at(2027, 2, 2, 20), name: 'Cake Decorating', code: 'CAKE-1', room: 'Kitchen 2', site: 'Main', tutors: ['Lee Example'], classId: 300 }];
const open = (more: object = {}) => { const calls = fakeServer({ gets: { [sourcePath]: { rows }, '/holiday': holidays }, classes, sessions: existing, ...more }); render(<MemoryRouter initialEntries={['/rollover']}><App /></MemoryRouter>); return calls; };
const choose = async () => {
  await userEvent.type(await screen.findByLabelText('First day of that period'), '2026-02-02');
  await userEvent.type(screen.getByLabelText('Last day classes started'), '2026-03-31');
  await userEvent.click(screen.getByRole('button', { name: 'Find classes' }));
  await screen.findByRole('checkbox', { name: 'Roll over Barista Basics BAR-3' });
};

describe('rolling classes into a new period', () => {
  it('lists what ran with how it went, and leaves a cancelled class unticked', async () => {
    open();
    await choose();
    const ticks = (name: string) => (screen.getByRole('checkbox', { name }) as HTMLInputElement).checked;
    expect([ticks('Roll over Barista Basics BAR-3'), ticks('Roll over First Aid FA-1'), ticks('Roll over Pottery POT-1')]).toEqual([true, true, false]);
    expect(screen.getByText('Full')).toBeTruthy();
    expect(screen.getByText('Cancelled')).toBeTruthy();
    expect(screen.getByText(/of 3 chosen/).textContent).toContain('2 of 3 chosen');
  });

  it('moves everything by whole weeks so each class keeps its weekday', async () => {
    open();
    await choose();
    await userEvent.type(screen.getByLabelText('First day of the new period'), '2027-02-01');
    expect(screen.getByText(/Every class moves/).textContent).toContain('52 weeks later');
  });

  it('shows where each class would land and what would need fixing, and creates nothing', async () => {
    const calls = open();
    await choose();
    await userEvent.type(screen.getByLabelText('First day of the new period'), '2027-02-01');
    await userEvent.click(screen.getByRole('button', { name: 'Preview 2 classes' }));
    const summary = await screen.findByText(/sessions\./);
    expect(summary.textContent).toContain('2 classes, 3 sessions. 1 class needs a look: 1 sessions while the college is closed, 1 room clashes, 0 tutor clashes.');
    const row = within(screen.getAllByRole('row').find(item => item.textContent?.includes('BAR-3') && item.textContent.includes('2027')) as HTMLElement);
    expect(row.getByText(/Kitchen 2 is used by Cake Decorating CAKE-1/)).toBeTruthy();
    expect(row.getByText(/Staff day/)).toBeTruthy();
    expect(screen.getByText(/Nothing has been created\./)).toBeTruthy();
    expect(calls.filter(call => !['GET'].includes(call.method)).map(call => call.url)).toEqual(expect.arrayContaining(['/a/v1/access']));
    expect(calls.some(call => call.url.includes('duplicate') && call.url !== '/a/v1/access')).toBe(false);
    expect(calls.filter(call => call.method === 'PUT' || call.method === 'DELETE')).toEqual([]);
  });

  it('is closed to a role that may not duplicate classes', async () => {
    open({ readOnly: ['CourseClass'] });
    expect((await screen.findByRole('alert')).textContent).toContain('Your role does not include duplicating classes');
  });
});

describe('rollover rules', () => {
  it('shifts by the nearest whole number of weeks', () => {
    expect(weekShift(dateOnly('2026-02-02'), dateOnly('2027-02-01'))).toBe(364);
    expect(weekShift(dateOnly('2026-02-02'), dateOnly('2027-02-03'))).toBe(364);
    expect(weekShift(dateOnly('2026-02-02'), dateOnly('2026-04-20'))).toBe(77);
  });
  it('keeps the clock time across daylight saving', () => {
    const before = new Date(2026, 2, 31, 18, 30);
    const after = moved(before, 14);
    expect([after.getDate(), after.getMonth(), after.getHours(), after.getMinutes()]).toEqual([14, 3, 18, 30]);
  });
  it('writes out a holiday that repeats every year, and stops where it is told to', () => {
    const yearly = [{ description: 'Australia Day', startDate: '2020-01-26', endDate: '2020-01-26', repeat: 'year', repeatEnd: 'never' }];
    expect(closures(yearly, dateOnly('2027-01-01'), dateOnly('2028-12-31')).map(item => item.start.getFullYear())).toEqual([2027, 2028]);
    const twice = [{ description: 'Break', startDate: '2026-12-21', endDate: '2026-12-23', repeat: 'week', repeatEnd: 'after', repeatEndAfter: 2 }];
    expect(closures(twice, dateOnly('2026-12-01'), dateOnly('2027-03-01'))).toHaveLength(2);
  });
  it('finds a tutor teaching two classes of the same run at once, and ignores a class clashing with itself', () => {
    const slot = (classId: number, hour: number, tutors: string[], room: string | null = null): Slot => ({ classId, start: new Date(2027, 1, 2, hour), end: new Date(2027, 1, 2, hour + 2), room, site: 'Main', tutors });
    const mine = [slot(1, 18, ['Rosa Example'], 'Kitchen 2')];
    const others = [{ ...slot(1, 18, ['Rosa Example'], 'Kitchen 2'), label: 'itself' }, { ...slot(2, 19, ['Rosa Example']), label: 'First Aid FA-1 (in this run)' }];
    expect(findings(mine, [], others)).toEqual([{ kind: 'tutor', when: mine[0]?.start, what: 'Rosa Example is teaching First Aid FA-1 (in this run)' }]);
  });
});
