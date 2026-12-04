import { describe, expect, it } from 'vitest';
import { buildSearch, formatCell, pageSummary, shownColumns } from './rules';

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
