import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { fakeServer, type FakeList } from '../test-server';
import { LISTS } from './definitions';

afterEach(() => { vi.unstubAllGlobals(); });

const classes = (count: number): FakeList => ({
  columns: [
    { title: 'Tags', attribute: 'tagColors', type: 'Tags', visible: true },
    { title: 'Course', attribute: 'course.name', visible: true },
    { title: 'Code', attribute: 'uniqueCode', visible: true },
    { title: 'Starts', attribute: 'startDateTime', type: 'Datetime', visible: true },
    { title: 'Fee', attribute: 'feeIncGst', type: 'Money', visible: true },
    { title: 'Type', attribute: 'type', visible: false, system: true },
    { title: 'Cancelled', attribute: 'isCancelled', type: 'Boolean', visible: true }
  ],
  rows: Array.from({ length: count }, (_, index) => ({
    id: String(200 + index),
    values: ['[]', index === 0 ? 'Barista Basics' : `Course ${index}`, `C-${index}`, '2027-03-01T23:00:00.000Z', '120.00', 'With Sessions', 'false']
  }))
});

const open = (path: string) => render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>);

describe('a rebuilt list', () => {
  it('shows live records with the columns the server names, written for a person to read', async () => {
    fakeServer({ records: { CourseClass: classes(3) } });
    open('/list/classes');
    const table = await screen.findByRole('table');
    expect(within(table).getAllByRole('columnheader').map(header => header.textContent)).toEqual(['Course', 'Code', 'Starts', 'Fee', 'Cancelled']);
    const first = within(table).getAllByRole('row')[1]!;
    expect(first.textContent).toContain('Barista Basics');
    expect(first.textContent).toContain('$120.00');
    expect(first.textContent).toContain('No');
    expect(screen.getByRole('status').textContent).toContain('Showing 1 to 3 of 3.');
  });

  it('opens the existing record screen from a row, and the existing list from the heading', async () => {
    fakeServer({ records: { CourseClass: classes(2) } });
    open('/list/classes');
    expect((await screen.findByRole('link', { name: 'Barista Basics' })).getAttribute('href')).toBe('/class/200');
    expect(screen.getByRole('link', { name: 'Open in existing onCourse' }).getAttribute('href')).toBe('/class');
  });

  it('moves through pages fifty at a time', async () => {
    const calls = fakeServer({ records: { CourseClass: classes(83) } });
    open('/list/classes');
    expect((await screen.findByText('Showing 1 to 50 of 83.')).textContent).toContain('Showing 1 to 50 of 83.');
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(await screen.findByText('Showing 51 to 83 of 83.')).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Next' }) as HTMLButtonElement).disabled).toBe(true);
    expect(calls.some(call => call.url.includes('offset=50'))).toBe(true);
  });

  it('searches in the server\'s own search language and says when nothing matches', async () => {
    const calls = fakeServer({ records: { CourseClass: classes(5) } });
    open('/list/classes');
    await screen.findByRole('table');
    await userEvent.type(screen.getByRole('searchbox'), 'barista{Enter}');
    expect(await screen.findByText('Showing 1 to 1 of 1 matching “barista”.')).toBeTruthy();
    const sent = new URL(calls.at(-1)!.url, 'http://localhost').searchParams.get('search');
    expect(sent).toBe('course.name ~ "barista" or course.code ~ "barista" or code ~ "barista"');
    await userEvent.clear(screen.getByRole('searchbox'));
    await userEvent.type(screen.getByRole('searchbox'), 'zzz{Enter}');
    expect(await screen.findByText('Nothing matches “zzz”.')).toBeTruthy();
  });

  it('says so, and offers a retry, when the list cannot be loaded', async () => {
    fakeServer({ records: {} });
    open('/list/classes');
    expect((await screen.findByRole('alert')).textContent).toContain('onCourse did not understand that search');
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy();
  });

  it('is not offered to a user whose role does not allow the list', async () => {
    fakeServer({ denied: ['CourseClass'], records: { CourseClass: classes(2) } });
    open('/list/classes');
    expect(await screen.findByRole('heading', { name: 'All areas' })).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('sends an unknown list to All areas', async () => {
    fakeServer();
    open('/list/nothing');
    expect(await screen.findByRole('heading', { name: 'All areas' })).toBeTruthy();
  });
});

describe('which lists are switched on', () => {
  it('offers a list only where the existing screen opens unfiltered, so both show the same records', () => {
    expect(LISTS.length).toBeGreaterThan(25);
    expect(LISTS.every(list => !list.legacyListPath.includes('?'))).toBe(true);
    expect(LISTS.map(list => list.key)).not.toContain('students');
  });
  it('never searches a field the server is known to refuse or fail on', () => {
    const fields = LISTS.flatMap(list => list.searchAttributes);
    expect(fields).not.toContain('uniqueCode');
    expect(fields).not.toContain('invoiceNumber');
    expect(fields.some(field => field.endsWith('fullName'))).toBe(false);
  });
  it('shows no search box on a list with nothing searchable yet', async () => {
    fakeServer({ records: { AssessmentSubmission: { columns: [{ title: 'Student', attribute: 'studentName', visible: true }], rows: [{ id: '1', values: ['Sam Lee'] }] } } });
    open('/list/assessmentSubmissions');
    await screen.findByRole('table');
    expect(screen.queryByRole('searchbox')).toBeNull();
  });
});

describe('a brief loss of connection', () => {
  it('is retried, so a moment of trouble during a deployment does not lock anyone out', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      fakeServer({ failFirst: 2, records: { CourseClass: classes(1) } });
      open('/list/classes');
      await vi.advanceTimersByTimeAsync(5000);
      expect(await screen.findByRole('table')).toBeTruthy();
    } finally { vi.useRealTimers(); }
  });
});
