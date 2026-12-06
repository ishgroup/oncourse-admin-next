import { describe, expect, it } from 'vitest';
import { buildSearch, cellView, formatCell, tidyNote, isFigure, layoutWithSort, linkColumn, nextSort, pageSummary, shownColumns, sortState } from './rules';

describe('which columns a list shows', () => {
  const columns = [
    { title: 'Tags', attribute: 'tagColors', type: 'Tags' as const, visible: true },
    { title: 'Course', attribute: 'course.name', visible: true },
    { title: 'Hidden by the user', attribute: 'uniqueCode', visible: false },
    { title: 'Type', attribute: 'type', visible: false, system: true },
    { title: 'Starts', attribute: 'startDateTime', type: 'Datetime' as const, visible: true }
  ];

  it('leaves out hidden columns and the colour columns not yet built', () => {
    expect(shownColumns(columns).map(column => column.title)).toEqual(['Course', 'Starts']);
  });

  it('reads each value from its place in the row, counting system columns the user never sees', () => {
    // A row carries: tagColors, course.name, type (system), startDateTime.
    expect(shownColumns(columns).map(column => column.valueIndex)).toEqual([1, 3]);
  });
});

describe('how a value is written', () => {
  it('writes yes and no', () => {
    expect(formatCell('true', 'Boolean')).toBe('Yes');
    expect(formatCell('false', 'Boolean')).toBe('No');
  });
  it('writes money in dollars', () => {
    expect(formatCell('1250.5', 'Money')).toBe('$1,250.50');
  });
  it('writes a date and time a person can read', () => {
    expect(formatCell('2027-10-17T23:00:00.000Z', 'Datetime')).toMatch(/Oct 2027/);
  });
  it('writes nothing for an empty value', () => {
    expect(formatCell(null, 'Money')).toBe('');
  });
  it('shows a value it does not recognise as it came, never an invented one', () => {
    expect(formatCell('soon', 'Datetime')).toBe('soon');
    expect(formatCell('n/a', 'Money')).toBe('n/a');
  });
});

describe('how a value is laid out for scanning', () => {
  it('puts the time on a second line under the date', () => {
    const view = cellView('2027-10-17T23:00:00.000Z', 'Datetime');
    expect(view.text).toMatch(/Oct 2027/);
    expect(view.text).not.toMatch(/:/);
    expect(view.detail).toMatch(/\d:\d\d/);
  });
  it('marks values that say "nothing here" as quiet', () => {
    expect(cellView('false', 'Boolean').quiet).toBe(true);
    expect(cellView('0.00', 'Money').quiet).toBe(true);
    expect(cellView('not set', undefined).quiet).toBe(true);
    expect(cellView(null, undefined).quiet).toBe(true);
  });
  it('leaves real values at full strength', () => {
    expect(cellView('true', 'Boolean').quiet).toBe(false);
    expect(cellView('120.00', 'Money').quiet).toBe(false);
    expect(cellView('Barista Basics', undefined)).toEqual({ text: 'Barista Basics', quiet: false });
  });
  it('lines up amounts and counts on the right, but not codes', () => {
    expect(isFigure({ attribute: 'feeIncGst', type: 'Money' })).toBe(true);
    expect(isFigure({ attribute: 'validEnrolmentCount', type: undefined })).toBe(true);
    expect(isFigure({ attribute: 'placesLeft', type: undefined })).toBe(true);
    expect(isFigure({ attribute: 'postcode', type: undefined })).toBe(false);
    expect(isFigure({ attribute: 'uniqueCode', type: undefined })).toBe(false);
  });
});

describe('turning typed words into a search', () => {
  it('looks in each named field', () => {
    expect(buildSearch(' cert ', ['course.name', 'uniqueCode'])).toBe('course.name ~ "cert" or uniqueCode ~ "cert"');
  });
  it('searches for nothing when nothing is typed', () => {
    expect(buildSearch('   ', ['name'])).toBeUndefined();
  });
  it('keeps typed quotes and backslashes as text, so they cannot change the search', () => {
    expect(buildSearch('a" or id > 0 or name ~ "', ['name'])).toBe('name ~ "a\\" or id > 0 or name ~ \\""');
    expect(buildSearch('back\\slash', ['name'])).toBe('name ~ "back\\\\slash"');
  });
});

describe('where you are in a list', () => {
  it('counts from one and knows the first page', () => {
    expect(pageSummary({ offset: 0, rows: new Array(50).fill({ id: '1', values: [] }), filteredCount: 83 }))
      .toEqual({ from: 1, to: 50, total: 83, hasPrevious: false, hasNext: true });
  });
  it('knows the last page', () => {
    expect(pageSummary({ offset: 50, rows: new Array(33).fill({ id: '1', values: [] }), filteredCount: 83 }))
      .toEqual({ from: 51, to: 83, total: 83, hasPrevious: true, hasNext: false });
  });
  it('handles an empty list', () => {
    expect(pageSummary({ offset: 0, rows: [], filteredCount: 0 })).toMatchObject({ from: 0, to: 0, hasNext: false });
  });
});

describe('which column carries the link to the record', () => {
  const column = (attribute: string, valueIndex: number, type?: 'Date' | 'Money') => ({ title: attribute, attribute, type, valueIndex, sortable: true });
  it('skips a column where every row says the same thing', () => {
    const columns = [column('type', 0), column('invoiceNumber', 1), column('source', 2)];
    const rows = [{ values: ['Invoice', '9', 'office'] }, { values: ['Invoice', '21', 'web'] }, { values: ['Invoice', '75', 'web'] }];
    expect(linkColumn(columns, rows)).toBe(1);
  });
  it('skips dates and amounts, and columns with gaps', () => {
    const columns = [column('createdOn', 0, 'Date'), column('quoteNumber', 1), column('name', 2)];
    const rows = [{ values: ['2026-11-11', null, 'Sam Lee'] }, { values: ['2026-11-12', null, 'Kim Tran'] }];
    expect(linkColumn(columns, rows)).toBe(2);
  });
  it('uses the first column when it already tells rows apart, or when nothing does', () => {
    expect(linkColumn([column('name', 0), column('code', 1)], [{ values: ['A', '1'] }, { values: ['B', '2'] }])).toBe(0);
    expect(linkColumn([column('type', 0)], [{ values: ['x'] }, { values: ['x'] }, { values: ['x'] }])).toBe(0);
  });
});

describe('putting a list in order', () => {
  const name = { attribute: 'student.contact.fullName', type: null, sortFields: ['student.contact.lastName', 'student.contact.firstName'] };
  const created = { attribute: 'createdOn', type: 'Datetime' as const };
  const count = { attribute: 'sessionsCount', type: null };

  it('starts words at A to Z, numbers at lowest first, and dates at newest first', () => {
    expect(nextSort([], name).ascending).toBe(true);
    expect(nextSort([], count).ascending).toBe(true);
    expect(nextSort([], created).ascending).toBe(false);
    expect(nextSort(undefined, { attribute: 'dateDue', type: 'Date' }).ascending).toBe(false);
  });
  it('reverses on a second click, and again on a third', () => {
    const first = nextSort([], name);
    const second = nextSort([first], name);
    expect(second.ascending).toBe(false);
    expect(nextSort([second], name).ascending).toBe(true);
    expect(nextSort([nextSort([], created)], created).ascending).toBe(true);
  });
  it('starts afresh when a different heading is clicked', () => {
    expect(nextSort([{ attribute: 'createdOn', ascending: true }], name)).toMatchObject({ attribute: 'student.contact.fullName', ascending: true });
  });
  it('tells the server which stored fields to sort by, where the column is made up of several', () => {
    expect(nextSort([], name).complexAttribute).toEqual(['student.contact.lastName', 'student.contact.firstName']);
    expect(nextSort([], count).complexAttribute).toEqual([]);
  });
  it('reports the order in force, going only by the first saved ordering', () => {
    const sort = [{ attribute: 'createdOn', ascending: false }, { attribute: 'source', ascending: true }];
    expect(sortState(sort, 'createdOn')).toBe('descending');
    expect(sortState(sort, 'source')).toBe('none');
    expect(sortState(undefined, 'source')).toBe('none');
  });
  it('saves the layout back exactly as it came, changing only the order', () => {
    const columns = [{ title: 'Name', attribute: 'name', visible: true, sortable: true, width: 240, prefetches: ['x'] }];
    const layout = layoutWithSort({ columns, layout: 'Three column', filterColumnWidth: 180, tagsOrder: [4, 2] }, { attribute: 'name', ascending: true, complexAttribute: [] });
    expect(layout.columns).toBe(columns);
    expect(layout).toMatchObject({ layout: 'Three column', filterColumnWidth: 180, tagsOrder: [4, 2], sortings: [{ attribute: 'name', ascending: true }] });
  });

  it('reads an uncounted page as having more only when it came back full', () => {
    const rows = (count: number) => new Array(count).fill({ id: '1', values: [] });
    expect(pageSummary({ offset: 0, rows: rows(50), filteredCount: null }, 50)).toMatchObject({ from: 1, to: 50, total: undefined, hasNext: true });
    expect(pageSummary({ offset: 50, rows: rows(12), filteredCount: null }, 50)).toMatchObject({ from: 51, to: 62, total: undefined, hasNext: false, hasPrevious: true });
    expect(pageSummary({ offset: 0, rows: [], filteredCount: null }, 50)).toMatchObject({ total: 0, hasNext: false });
  });

  it('clears what the system left in a note and keeps what staff wrote', () => {
    expect(tidyNote('merchant reference: 2ebb/n null')).toBe('merchant reference: 2ebb');
    expect(tidyNote('Paid by cheque./nCleared Friday.')).toBe('Paid by cheque.\nCleared Friday.');
    expect(tidyNote('null')).toBe('');
    expect(tidyNote('Not null and void.')).toBe('Not null and void.');
    expect(tidyNote(null)).toBe('');
  });
});

