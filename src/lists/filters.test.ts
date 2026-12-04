import { describe, expect, it } from 'vitest';
import { activeFilters, buildFilter, filtersFromLegacyPath, usualFilters, type FilterGroup } from './filters';
import { FILTERS } from './filters.data';

const groups: FilterGroup[] = [
  { title: 'Type', filters: [{ name: 'Classes', expression: 'a == 1' }, { name: 'Traineeships', expression: 'a == 2' }] },
  { title: 'Show', filters: [{ name: 'Current classes', expression: 'b', usual: true }, { name: 'Self-paced classes', expression: 'c', usual: true }, { name: 'Finished classes', expression: 'd' }] }
];

describe('the filter expression', () => {
  it('lets any ticked filter in a group match, and requires every group', () => {
    expect(buildFilter(groups, ['Traineeships', 'Current classes', 'Finished classes'])).toBe('(a == 2) and ( (b) or (d) )');
  });
  it('is built exactly as the existing client builds it', () => {
    // From the existing client: one filter is "(x)"; several in a group are "( (x) or (y) )"; groups join with " and ".
    expect(buildFilter(groups, ['Current classes'])).toBe('(b)');
    expect(buildFilter(groups, ['Current classes', 'Self-paced classes'])).toBe('( (b) or (c) )');
  });
  it('sends nothing when nothing is ticked', () => {
    expect(buildFilter(groups, [])).toBeUndefined();
  });
});

describe('which filters are on', () => {
  it('starts with the usual ones', () => {
    expect(usualFilters(groups)).toEqual(['Current classes', 'Self-paced classes']);
    expect(activeFilters(null, usualFilters(groups), groups)).toEqual(['Current classes', 'Self-paced classes']);
  });
  it('treats an empty value in the address as everything turned off', () => {
    expect(activeFilters('', usualFilters(groups), groups)).toEqual([]);
  });
  it('ignores a name in the address that is not a filter of this list', () => {
    expect(activeFilters('Finished classes,Not a filter', [], groups)).toEqual(['Finished classes']);
  });
  it('reads an existing-client address the way the existing client does', () => {
    expect(filtersFromLegacyPath('/class?filter=@Traineeships,@Current_classes,@Self_paced_classes', groups)).toEqual(['Traineeships', 'Current classes']);
    expect(filtersFromLegacyPath('/class', groups)).toBeUndefined();
  });
});

describe('the built-in filters', () => {
  it('give every filter a name and an expression, with no name used twice in a list', () => {
    for (const [entity, list] of Object.entries(FILTERS)) {
      const names = list.flatMap(group => group.filters.map(filter => filter.name));
      expect(new Set(names).size, entity).toBe(names.length);
      expect(list.flatMap(group => group.filters).every(filter => filter.name && filter.expression), entity).toBe(true);
      expect(names.some(name => name.includes(',')), entity).toBe(false);
    }
  });
});
