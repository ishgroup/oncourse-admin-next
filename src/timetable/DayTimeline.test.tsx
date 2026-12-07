import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SessionProvider } from '../session/SessionContext';
import { fakeServer } from '../test-server';
import { DayTimeline } from './DayTimeline';

const DAY = new Date(2026, 11, 7);
const NOW = new Date(2026, 11, 7, 14, 40);
const at = (hour: number) => new Date(2026, 11, 7, hour).toISOString();
const session = (id: number, from: number, to: number, room: string, classId: number, name: string) => ({ id, name, code: `C-${id}`, room, site: 'Morwell', tutors: ['Rosa Example'], classId, start: at(from), end: at(to) });
afterEach(() => { vi.unstubAllGlobals(); });
const draw = (sessions: ReturnType<typeof session>[], marks = {}) => { fakeServer({}); return render(<MemoryRouter><SessionProvider><DayTimeline sessions={sessions} day={DAY} now={NOW} classes={{}} marks={marks} /></SessionProvider></MemoryRouter>); };

describe('a day as a timeline', () => {
  it('puts each class on its room\'s row, linked to the class, with the present marked', async () => {
    draw([session(1, 9, 12, 'Room 1', 200, 'First Aid'), session(2, 13, 16, 'Kitchen 2', 201, 'Barista Basics')]);
    const timeline = within(await screen.findByRole('group', { name: 'Sessions by room' }));
    expect((await timeline.findByRole('link', { name: 'First Aid' })).getAttribute('href')).toBe('/list/classes/200');
    expect(timeline.getByText('Kitchen 2')).toBeTruthy();
    expect(timeline.getByText('Now 2:40 pm')).toBeTruthy();
  });

  it('offers the roll on a class whose roll is due', async () => {
    draw([session(2, 13, 16, 'Kitchen 2', 201, 'Barista Basics')], { 201: [{ sessionId: 2, attendanceType: 'Unmarked' }] });
    expect((await screen.findByRole('link', { name: 'Mark the roll' })).getAttribute('href')).toBe('/roll/201/2');
  });

  it('says so when two sessions overlap in one room', async () => {
    draw([session(1, 9, 12, 'Kitchen 2', 200, 'First Aid'), session(2, 11, 13, 'Kitchen 2', 201, 'Barista Basics')]);
    expect(await screen.findByText('Sessions overlap')).toBeTruthy();
  });
});
