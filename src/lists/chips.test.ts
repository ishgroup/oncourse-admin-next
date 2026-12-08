import { describe, expect, it } from 'vitest';
import { CHIPS, chipsFor, chosenChip } from './chips';
import { FILTERS } from './filters.data';

describe('quick filters', () => {
  it('reuse the existing client\'s own expressions wherever it has one with the same name', () => {
    const existing = new Map(Object.values(FILTERS).flatMap(groups => groups.flatMap(group => group.filters.map(option => [option.expression, option.name] as const))));
    expect(existing.has(CHIPS.Contact?.[0]?.filter(new Date()) ?? '')).toBe(true);
    expect(existing.has(CHIPS.AbstractInvoice?.[0]?.filter(new Date()) ?? '')).toBe(true);
    expect(existing.has(CHIPS.CourseClass?.[0]?.filter(new Date()) ?? '')).toBe(true);
  });

  it('counts the last seven days from today', () => {
    expect(chosenChip('Enrolment', 'week')?.filter(new Date(2026, 11, 8))).toBe('createdOn >= 2026-12-01');
  });

  it('has none for a list without them, and ignores an unknown chip in the address', () => {
    expect(chipsFor('Room')).toEqual([]);
    expect(chosenChip('CourseClass', 'nonsense')).toBeUndefined();
    expect(chosenChip('CourseClass', 'no-tutor')?.title).toBe('No tutor');
  });
});
