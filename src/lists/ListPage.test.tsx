import { render, screen, waitFor, within } from '@testing-library/react';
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
    open('/lists/classes');
    const table = await screen.findByRole('table');
    expect(within(table).getAllByRole('columnheader').map(header => header.textContent)).toEqual(['Course', 'Code', 'Starts', 'Fee', 'Cancelled']);
    const first = within(table).getAllByRole('row')[1]!;
    expect(first.textContent).toContain('Barista Basics');
    expect(first.textContent).toContain('$120.00');
    expect(first.textContent).toContain('No');
    expect(screen.getByRole('status').textContent).toContain('Showing 1 to 3 of 3.');
  });

  it('opens every list\'s records here, with the existing list one link away', async () => {
    const audit: FakeList = { columns: [{ title: 'Who', attribute: 'systemUser.fullName', visible: true }], rows: [{ id: '7', values: ['Sam Lee'] }, { id: '8', values: ['Kim Tran'] }] };
    fakeServer({ records: { CourseClass: classes(2), Audit: audit } });
    const view = open('/lists/classes');
    expect((await screen.findByRole('link', { name: 'Barista Basics' })).getAttribute('href')).toBe('/list/classes/200');
    expect(screen.getByRole('link', { name: 'Open in existing onCourse' }).getAttribute('href')).toBe('/class');
    view.unmount();
    open('/list/auditLogging');
    expect((await screen.findByRole('link', { name: 'Sam Lee' })).getAttribute('href')).toBe('/list/auditLogging/7');
    // Every list now has a page for its records.
    expect(LISTS.filter(list => !list.recordHere).map(list => list.key)).toEqual([]);
  });

  it('moves through pages fifty at a time', async () => {
    const calls = fakeServer({ records: { CourseClass: classes(83) } });
    open('/lists/classes');
    expect((await screen.findByText('Showing 1 to 50 of 83.')).textContent).toContain('Showing 1 to 50 of 83.');
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(await screen.findByText('Showing 51 to 83 of 83.')).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Next' }) as HTMLButtonElement).disabled).toBe(true);
    expect(calls.some(call => (call.body as { offset?: number } | undefined)?.offset === 50)).toBe(true);
  });

  it('searches in the server\'s own search language and says when nothing matches', async () => {
    const calls = fakeServer({ records: { CourseClass: classes(5) } });
    open('/lists/classes');
    await screen.findByRole('table');
    await userEvent.type(screen.getByRole('searchbox'), 'barista{Enter}');
    expect(await screen.findByText('Showing 1 to 1 of 1 matching “barista”.')).toBeTruthy();
    const sent = (calls.at(-1)!.body as { search?: string }).search;
    expect(sent).toBe('course.name ~ "barista" or course.code ~ "barista" or code ~ "barista"');
    await userEvent.clear(screen.getByRole('searchbox'));
    await userEvent.type(screen.getByRole('searchbox'), 'zzz{Enter}');
    expect(await screen.findByText('Nothing matches “zzz”.')).toBeTruthy();
  });

  it('says so, and offers a retry, when the list cannot be loaded', async () => {
    fakeServer({ records: {} });
    open('/lists/classes');
    expect((await screen.findByRole('alert')).textContent).toContain('onCourse did not understand that search');
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy();
  });

  it('is not offered to a user whose role does not allow the list', async () => {
    fakeServer({ denied: ['CourseClass'], records: { CourseClass: classes(2) } });
    open('/lists/classes');
    expect(await screen.findByRole('heading', { name: 'All areas' })).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('sends an unknown list to All areas', async () => {
    fakeServer();
    open('/list/nothing');
    expect(await screen.findByRole('heading', { name: 'All areas' })).toBeTruthy();
  });
});

describe('filters', () => {
  // The menu's own count of overdue invoices is a separate question; the list's is the last one it asked.
  const lastFilter = (calls: { url?: string; body?: unknown }[]) => (calls.filter(call => call.url?.includes('/list?entity=') && !call.url.includes('entity=AbstractInvoice')).at(-1)!.body as { filter?: string }).filter;

  it('starts with the filters the existing screen starts with, so both show the same records', async () => {
    const calls = fakeServer({ records: { CourseClass: classes(3) } });
    open('/lists/classes');
    await screen.findByRole('table');
    expect((screen.getByRole('checkbox', { name: 'Current classes' }) as HTMLInputElement).checked).toBe(true);
    expect((screen.getByRole('checkbox', { name: 'Finished classes' }) as HTMLInputElement).checked).toBe(false);
    expect(lastFilter(calls)).toContain('startDateTime < tomorrow and endDateTime >= today');
    expect(lastFilter(calls)).not.toContain('endDateTime before today');
  });

  it('opens Students as the contact list with the Students filter on, and only those records', async () => {
    const contacts: FakeList = {
      columns: [{ title: 'Name', attribute: 'fullName', visible: true }],
      rows: [{ id: '1', values: ['Sam Lee'] }, { id: '2', values: ['Acme Training'] }, { id: '3', values: ['Kim Tran'] }],
      selects: { 'isStudent == true': ['1', '3'], 'isCompany == true': ['2'] }
    };
    const calls = fakeServer({ records: { Contact: contacts } });
    open('/list/students');
    expect(await screen.findByRole('heading', { level: 1, name: 'Students' })).toBeTruthy();
    expect(await screen.findByText('Showing 1 to 2 of 2.')).toBeTruthy();
    expect(lastFilter(calls)).toBe('(isStudent == true)');
    expect(screen.queryByText('Acme Training')).toBeNull();
    expect(screen.getByRole('link', { name: 'Sam Lee' }).getAttribute('href')).toBe('/list/students/1');
  });

  it('applies a ticked filter, keeps it in the address, and can go back to the usual ones', async () => {
    const calls = fakeServer({ records: { CourseClass: classes(3) } });
    open('/lists/classes');
    await screen.findByRole('table');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Finished classes' }));
    await waitFor(() => expect(lastFilter(calls)).toContain('endDateTime before today'));
    await userEvent.click(screen.getByRole('button', { name: 'Back to the usual filters' }));
    await waitFor(() => expect(lastFilter(calls)).not.toContain('endDateTime before today'));
    await userEvent.click(screen.getByRole('button', { name: 'Show everything' }));
    await waitFor(() => expect(lastFilter(calls)).toBeUndefined());
  });

  it('names the filters that left a list empty, and offers everything in the same breath', async () => {
    const calls = fakeServer({ records: { CourseClass: classes(0) } });
    open('/lists/classes');
    await waitFor(() => expect(screen.getByRole('status').textContent).toContain('Nothing matches the filters that are on: Current classes'));
    await userEvent.click(within(screen.getByRole('status')).getByRole('button', { name: 'Show everything' }));
    await waitFor(() => expect(lastFilter(calls)).toBeUndefined());
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('There are no records yet.'));
  });

  it('pages through a list the service does not count, without inventing a total', async () => {
    fakeServer({ records: { CourseClass: classes(60) }, uncounted: ['CourseClass'] });
    open('/lists/classes');
    await screen.findByRole('table');
    expect(screen.getByRole('status').textContent).toBe('Showing 1 to 50.');
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('Showing 51 to 60.'));
    expect((screen.getByRole('button', { name: 'Next' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('writes where an enrolment came from as a word, not the service\'s code', async () => {
    fakeServer({ records: { Enrolment: { columns: [{ title: 'Source', attribute: 'source', visible: true }, { title: 'Name', attribute: 'student.contact.fullName', visible: true }], rows: [{ id: '1', values: ['office', 'Sam Lee'] }, { id: '2', values: ['web', 'Ana Reyes'] }] } } });
    open('/lists/enrolments');
    const table = await screen.findByRole('table');
    expect(within(table).getAllByRole('row').slice(1).map(row => row.textContent)).toEqual(['OfficeSam Lee', 'WebsiteAna Reyes']);
  });

  it('keeps the filters when searching and paging', async () => {
    const calls = fakeServer({ records: { CourseClass: classes(83) } });
    open('/lists/classes?f=Cancelled%20classes');
    await screen.findByRole('table');
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    await waitFor(() => expect((calls.at(-1)!.body as { offset?: number }).offset).toBe(50));
    expect(lastFilter(calls)).toBe('(isCancelled is true)');
    await userEvent.type(screen.getByRole('searchbox'), 'barista{Enter}');
    await waitFor(() => expect((calls.at(-1)!.body as { search?: string }).search).toContain('barista'));
    expect(lastFilter(calls)).toBe('(isCancelled is true)');
  });
});

describe('sorting by a column heading', () => {
  const people: FakeList = {
    columns: [
      { title: 'Name', attribute: 'name', visible: true, sortable: true, width: 240, sortFields: ['lastName', 'firstName'] },
      { title: 'Suburb', attribute: 'suburb', visible: true, sortable: true },
      { title: 'Opened', attribute: 'createdOn', type: 'Date', visible: true, sortable: true },
      { title: 'Notes', attribute: 'notesCount', visible: true }
    ],
    rows: [
      { id: '1', values: ['Morwell Campus', 'Morwell', '2026-03-01', '2'] },
      { id: '2', values: ['Bairnsdale Campus', 'Bairnsdale', '2027-01-15', '0'] },
      { id: '3', values: ['Sale Campus', 'Sale', '2025-07-09', '5'] }
    ]
  };
  const names = () => screen.getAllByRole('row').slice(1).map(row => row.querySelector('td')!.textContent);
  const saved = (calls: { url: string; method: string; body?: unknown }[]) => calls.filter(call => call.method === 'PUT').at(-1);

  it('orders A to Z on the first click and Z to A on the second, and shows which is in force', async () => {
    fakeServer({ records: { Site: people } });
    open('/list/sites');
    await screen.findByRole('table');
    await userEvent.click(screen.getByRole('button', { name: 'Name' }));
    await waitFor(() => expect(names()).toEqual(['Bairnsdale Campus', 'Morwell Campus', 'Sale Campus']));
    expect(screen.getByRole('columnheader', { name: 'Name' }).getAttribute('aria-sort')).toBe('ascending');
    await userEvent.click(screen.getByRole('button', { name: 'Name' }));
    await waitFor(() => expect(names()).toEqual(['Sale Campus', 'Morwell Campus', 'Bairnsdale Campus']));
    expect(screen.getByRole('columnheader', { name: 'Name' }).getAttribute('aria-sort')).toBe('descending');
  });

  it('puts the newest first when a date heading is first clicked', async () => {
    fakeServer({ records: { Site: people } });
    open('/list/sites');
    await screen.findByRole('table');
    await userEvent.click(screen.getByRole('button', { name: 'Opened' }));
    await waitFor(() => expect(names()).toEqual(['Bairnsdale Campus', 'Morwell Campus', 'Sale Campus']));
    expect(screen.getByRole('columnheader', { name: 'Opened' }).getAttribute('aria-sort')).toBe('descending');
    expect(screen.getByRole('columnheader', { name: 'Name' }).getAttribute('aria-sort')).toBe('none');
  });

  it('saves the order to the person\'s own layout, leaving their columns exactly as they were', async () => {
    const calls = fakeServer({ records: { Site: people } });
    open('/list/sites');
    await screen.findByRole('table');
    await userEvent.click(screen.getByRole('button', { name: 'Name' }));
    await waitFor(() => expect(saved(calls)).toBeTruthy());
    expect(saved(calls)!.url).toBe('/a/v1/list/column?tableModelIdentifier=Site');
    const body = saved(calls)!.body as { sortings: unknown; columns: unknown; layout: unknown };
    expect(body.sortings).toEqual([{ attribute: 'name', ascending: true, complexAttribute: ['lastName', 'firstName'] }]);
    expect(body.columns).toEqual(people.columns);
    expect(body.layout).toBe('Three column');
  });

  it('offers no sorting on a column the server cannot sort by', async () => {
    fakeServer({ records: { Site: people } });
    open('/list/sites');
    await screen.findByRole('table');
    expect(screen.queryByRole('button', { name: 'Notes' })).toBeNull();
  });

  it('goes back to the first page when the order changes', async () => {
    const calls = fakeServer({ records: { CourseClass: { ...classes(83), columns: classes(1).columns.map(column => ({ ...column, sortable: true })) } } });
    open('/lists/classes?from=50');
    await screen.findByText('Showing 51 to 83 of 83.');
    await userEvent.click(screen.getByRole('button', { name: 'Code' }));
    expect(await screen.findByText('Showing 1 to 50 of 83.')).toBeTruthy();
    expect((calls.at(-1)!.body as { offset?: number }).offset).toBe(0);
  });

  it('says so and keeps the old order when the order cannot be saved', async () => {
    fakeServer({ records: { Site: people }, refuseLayout: true });
    open('/list/sites');
    await screen.findByRole('table');
    await userEvent.click(screen.getByRole('button', { name: 'Name' }));
    expect((await screen.findByRole('alert')).textContent).toContain('The order could not be changed.');
    expect(names()).toEqual(['Morwell Campus', 'Bairnsdale Campus', 'Sale Campus']);
  });
});

describe('which lists are switched on', () => {
  it('includes the lists that open with a filter, and leaves VET reporting to Compliance', () => {
    expect(LISTS.length).toBeGreaterThan(40);
    expect(LISTS.map(list => list.key)).toEqual(expect.arrayContaining(['students', 'tutors', 'companies', 'quotes', 'traineeships']));
    expect(LISTS.map(list => list.key)).not.toContain('vetReporting');
    expect(LISTS.find(list => list.key === 'students')?.legacyRecordPath).toBe('/contact/');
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
      open('/lists/classes');
      await vi.advanceTimersByTimeAsync(5000);
      expect(await screen.findByRole('table')).toBeTruthy();
    } finally { vi.useRealTimers(); }
  });
});

describe('a list inside a record', () => {
  it('leaves out a column that only repeats what the page already says', async () => {
    const { RollTable } = await import('./RollTable');
    const columns = [{ title: 'Student', attribute: 'student', visible: true }, { title: 'Class', attribute: 'class', visible: true }, { title: 'Status', attribute: 'status', visible: true }];
    const rows = [{ id: '1', values: ['Sam Lee', 'BAR-3', 'Active'] }, { id: '2', values: ['Kim Tran', 'BAR-3', 'Active'] }];
    render(<MemoryRouter><RollTable columns={columns} rows={rows} recordHref={id => `/x/${id}`} alreadySaid={['BAR-3']} /></MemoryRouter>);
    expect(screen.getAllByRole('columnheader').map(cell => cell.textContent)).toEqual(['Student', 'Status']);
  });
});

describe('the filter panel', () => {
  it('folds behind a More filters button that says how many are on', async () => {
    fakeServer({ records: { CourseClass: { columns: [{ title: 'Course', attribute: 'course.name', visible: true }], rows: [{ id: '200', values: ['Barista Basics'] }] } } });
    render(<MemoryRouter initialEntries={['/lists/classes']}><App /></MemoryRouter>);
    const toggle = await screen.findByRole('button', { name: /^More filters/ });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(toggle.textContent).toMatch(/\(\d+ on\)/);
    await userEvent.click(toggle);
    expect(screen.getByRole('button', { name: 'Hide filters' }).getAttribute('aria-expanded')).toBe('true');
    expect(document.getElementById('list-filters')?.getAttribute('data-open')).toBe('true');
  });
});

describe('tags and saved filters in a list', () => {
  const people: FakeList = {
    columns: [
      { title: 'Last name', attribute: 'lastName', visible: true },
      { title: 'First name', attribute: 'firstName', visible: true },
      { title: 'Tags', attribute: 'tagColors', type: 'Tags', visible: true }
    ],
    rows: [
      { id: '10', values: ['Lee', 'Sam', '[1f6fa8, c3352a]'] },
      { id: '11', values: ['Tran', 'Kim', '[7a3e9d]'] },
      { id: '12', values: ['Nair', 'Priya', '[]'] }
    ],
    tagged: { '901': ['10'], '902': ['11'], '911': ['10'] },
    selects: { 'postcode in': ['12'] }
  };
  const tags = [
    { id: 900, name: 'Funding', type: 'Tag', childTags: [{ id: 901, name: 'Skills First', color: '1f6fa8' }, { id: 902, name: 'Fee for service', color: '7a3e9d' }] },
    { id: 910, name: 'Follow up', type: 'Tag', childTags: [{ id: 911, name: 'Call back', color: 'c3352a' }] }
  ];
  const saved = [{ id: 1, name: 'Gippsland postcodes', entity: 'Contact', expression: 'postcode in ("3840")', showForCurrentOnly: false }];
  const server = (more: Record<string, unknown> = {}) => fakeServer({ records: { Contact: people }, gets: { '/tag/list?entityName=Contact': tags, '/filter?entity=Contact': saved, ...more } });

  it('shows each record\'s tags beside its name, readable in words', async () => {
    server();
    open('/lists/contacts?f=');
    const row = (await screen.findByRole('link', { name: 'Lee' })).closest('tr') as HTMLElement;
    await waitFor(() => expect(within(row).getByRole('img').getAttribute('aria-label')).toBe('Tags: Skills First, Call back'));
    expect(within(screen.getByRole('table')).getAllByRole('columnheader').map(header => header.textContent)).not.toContain('Tags');
  });

  it('narrows the list by a ticked tag, sent the way the list service takes it', async () => {
    const calls = server();
    open('/lists/contacts?f=');
    await userEvent.click(await screen.findByRole('checkbox', { name: 'Fee for service' }));
    await waitFor(() => expect((calls.at(-1)!.body as { tagGroups?: unknown }).tagGroups).toEqual([{ tagIds: [902] }]));
    expect(await screen.findByText('Showing 1 to 1 of 1.')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Tran' })).toBeTruthy();
    expect(screen.getByRole('group', { name: 'Funding' })).toBeTruthy();
  });

  it('offers the college\'s saved filters and applies one', async () => {
    const calls = server();
    open('/lists/contacts?f=');
    const group = await screen.findByRole('group', { name: 'Saved filters' });
    await userEvent.click(within(group).getByRole('checkbox', { name: 'Gippsland postcodes' }));
    await waitFor(() => expect((calls.at(-1)!.body as { filter?: string }).filter).toBe('(postcode in ("3840"))'));
    expect(await screen.findByRole('link', { name: 'Nair' })).toBeTruthy();
  });

  it('goes without tags when the role may not read them, and still shows the list', async () => {
    fakeServer({ records: { Contact: people }, denied: ['Tag'] });
    open('/lists/contacts?f=');
    const row = (await screen.findByRole('link', { name: 'Lee' })).closest('tr') as HTMLElement;
    expect(within(row).getByRole('img').getAttribute('aria-label')).toBe('2 tags');
    expect(screen.queryByRole('group', { name: 'Funding' })).toBeNull();
  });
});

describe('a record beside its list', () => {
  const wide = (matches: boolean) => vi.stubGlobal('matchMedia', (media: string) => ({ matches, media, addEventListener: () => undefined, removeEventListener: () => undefined }));

  it('opens beside the list on a wide screen, marks the row, and keeps the list in view', async () => {
    wide(true);
    fakeServer({ records: { CourseClass: classes(3) } });
    open('/lists/classes');
    const table = await screen.findByRole('table');
    await userEvent.click(within(table).getByRole('link', { name: 'Barista Basics' }));
    const panel = await screen.findByRole('complementary', { name: 'Barista Basics' });
    expect(within(panel).getByText('Code').nextSibling?.textContent).toBe('C-0');
    expect(within(panel).getByText('Fee').nextSibling?.textContent).toBe('$120.00');
    expect(within(panel).getByRole('link', { name: 'Open the full record' }).getAttribute('href')).toBe('/list/classes/200');
    expect(within(table).getByRole('link', { name: 'Barista Basics' }).closest('tr')?.className).toBe('row-open');
    expect(screen.getByRole('table')).toBe(table);
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('complementary', { name: 'Barista Basics' })).toBeNull();
  });

  it('opens straight from an address that names the record, so it can be shared', async () => {
    wide(true);
    fakeServer({ records: { CourseClass: classes(3) } });
    open('/lists/classes?open=201');
    expect(await screen.findByRole('complementary', { name: 'Course 1' })).toBeTruthy();
  });

  it('goes to the full record on a narrow screen', async () => {
    wide(false);
    fakeServer({ records: { CourseClass: classes(3) } });
    open('/lists/classes?open=201');
    await screen.findByRole('table');
    expect(screen.queryByRole('complementary', { name: 'Course 1' })).toBeNull();
    expect(within(screen.getByRole('table')).getByRole('link', { name: 'Course 1' }).getAttribute('href')).toBe('/list/classes/201');
  });
});

describe('quick filters', () => {
  const lastAsked = (calls: { url?: string; body?: unknown }[]) => (calls.filter(call => call.url?.includes('/list?entity=CourseClass')).at(-1)!.body as { filter?: string }).filter;

  it('asks the chosen question in place of the boxes below, and keeps it in the address', async () => {
    const calls = fakeServer({ records: { CourseClass: classes(3) } });
    open('/lists/classes');
    await screen.findByRole('table');
    const row = screen.getByRole('group', { name: 'Quick filters' });
    await userEvent.click(within(row).getByRole('button', { name: 'No tutor' }));
    await waitFor(() => expect(lastAsked(calls)).toBe('tutorRoles is null and isCancelled is false and endDateTime >= today'));
    expect(within(row).getByRole('button', { name: 'No tutor' }).getAttribute('aria-pressed')).toBe('true');
    expect((screen.getByRole('checkbox', { name: 'Current classes' }) as HTMLInputElement).checked).toBe(false);
  });

  it('sets the quick filter aside when a box is ticked, and All clears everything', async () => {
    const calls = fakeServer({ records: { CourseClass: classes(3) } });
    open('/lists/classes?c=completed');
    await screen.findByRole('table');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Current classes' }));
    await waitFor(() => expect(lastAsked(calls)).toContain('startDateTime < tomorrow and endDateTime >= today'));
    expect(screen.getByRole('button', { name: 'Completed' }).getAttribute('aria-pressed')).toBe('false');
    await userEvent.click(screen.getByRole('button', { name: 'All' }));
    await waitFor(() => expect(lastAsked(calls)).toBeUndefined());
    expect(screen.getByRole('button', { name: 'All' }).getAttribute('aria-pressed')).toBe('true');
  });
});
