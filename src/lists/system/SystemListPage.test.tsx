import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../App';
import { fakeServer, type FakeList } from '../../test-server';

afterEach(() => { vi.unstubAllGlobals(); });
const wide = (matches: boolean) => vi.stubGlobal('matchMedia', (media: string) => ({ matches, media, addEventListener: () => undefined, removeEventListener: () => undefined }));

const column = (title: string, attribute: string) => ({ title, attribute, visible: true });
const classes: FakeList = {
  columns: [column('Course', 'course.name'), column('Code', 'uniqueCode'), column('Starts', 'startDateTime'), column('Ends', 'endDateTime'), column('Site', 'room.site.name'), column('Tutors', 'tutorsAbridged'), column('Enrolments', 'validEnrolmentCount'), column('Fee', 'feeIncGst'), column('Cancelled', 'isCancelled')],
  rows: [
    { id: '200', values: ['Barista Basics', 'BAR-3', '2027-02-08T07:00:00Z', '2027-02-22T10:00:00Z', 'Riverbend', 'Rosa Example', '9', '120', 'false'], more: { maximumPlaces: '12', minimumPlaces: '6', isShownOnWeb: 'true' } },
    { id: '201', values: ['Entry to Care', 'CARE-1', '2027-02-15T07:00:00Z', '2027-03-22T10:00:00Z', 'Riverbend', '', '4', '185', 'false'], more: { maximumPlaces: '16', minimumPlaces: '8', isShownOnWeb: 'true' } },
    { id: '202', values: ['First Aid', 'FA-14', '2026-11-12T07:00:00Z', '2026-11-12T10:00:00Z', 'Hillside', 'Ken Example', '10', '150', 'false'], more: { maximumPlaces: '10', minimumPlaces: '4', isShownOnWeb: 'false' } }
  ],
  selects: { 'tutorRoles is null': ['201'] }
};
const open = (path = '/list/classes') => {
  const calls = fakeServer({ records: { CourseClass: classes } });
  render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>);
  return calls;
};

describe('Classes, in the design system\'s shape', () => {
  it('shows each class with its code over its name, its status, a second badge only for a problem, and its capacity', async () => {
    wide(false);
    open();
    const table = await screen.findByRole('table', { name: 'Classes' });
    const care = within(table).getByText('Entry to Care').closest('tr')!;
    expect(within(care).getByText('CARE-1').className).toBe('oc-code');
    expect([...care.querySelectorAll('.oc-badge')].map(badge => badge.textContent)).toEqual(['Upcoming', 'No tutor']);
    expect(within(care).getByRole('img', { name: '4 of 16' })).toBeTruthy();
    const firstAid = within(table).getByText('First Aid').closest('tr')!;
    expect([...firstAid.querySelectorAll('.oc-badge')].map(badge => badge.textContent)).toEqual(['Completed']);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Classes3');
  });

  it('asks the server for its columns, and the quick filter\'s question when one is chosen', async () => {
    wide(false);
    const calls = open();
    await screen.findByRole('table', { name: 'Classes' });
    await userEvent.click(within(screen.getByRole('group', { name: 'Quick filters' })).getByRole('button', { name: 'No tutor' }));
    await waitFor(() => expect(within(screen.getByRole('table', { name: 'Classes' })).getAllByRole('row')).toHaveLength(2));
    const plain = calls.filter(call => call.url.startsWith('/a/v1/list/plain?entity=CourseClass')).at(-1)!;
    const asked = new URL(plain.url, 'http://localhost').searchParams;
    expect(asked.get('search')).toBe('tutorRoles is null and isCancelled is false and endDateTime >= today');
    expect(asked.get('columns')).toContain('tutorsAbridged');
    expect(screen.getByRole('button', { name: 'No tutor' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('opens a class beside the list on a wide screen, with its numbers and details, and the way to the full record', async () => {
    wide(true);
    open();
    const table = await screen.findByRole('table', { name: 'Classes' });
    await userEvent.click(within(table).getByText('Barista Basics'));
    const panel = await screen.findByRole('region', { name: 'Barista Basics' });
    expect(within(panel).getByText('9/12')).toBeTruthy();
    expect(within(panel).getByText('Rosa Example')).toBeTruthy();
    expect(within(panel).getByRole('link', { name: 'Open the full record' }).getAttribute('href')).toBe('/list/classes/200');
    expect(within(table).getByText('Barista Basics').closest('tr')?.className).toBe('oc-row oc-row--selected');
  });

  it('goes to the full record on a narrow screen, and keeps every filter one link away', async () => {
    wide(false);
    open();
    const table = await screen.findByRole('table', { name: 'Classes' });
    expect(screen.getByRole('link', { name: 'All filters and columns' }).getAttribute('href')).toBe('/lists/classes');
    await userEvent.click(within(table).getByText('Barista Basics'));
    await waitFor(() => expect(screen.queryByRole('table', { name: 'Classes' })).toBeNull());
  });

  it('searches in the server\'s own language', async () => {
    wide(false);
    const calls = open();
    await screen.findByRole('table', { name: 'Classes' });
    await userEvent.type(screen.getByRole('searchbox'), 'care{Enter}');
    await waitFor(() => expect(within(screen.getByRole('table', { name: 'Classes' })).getAllByRole('row')).toHaveLength(2));
    const plain = calls.filter(call => call.url.startsWith('/a/v1/list/plain?entity=CourseClass')).at(-1)!;
    expect(new URL(plain.url, 'http://localhost').searchParams.get('search')).toBe('(course.name ~ "care" or course.code ~ "care" or code ~ "care")');
  });
});
