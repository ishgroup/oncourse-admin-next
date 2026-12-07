import { describe, expect, it } from 'vitest';
import { namesByColour, rowTagColours, safeColour, savedFilterGroup, tagGroupsFor, tagRoots, tickedNames, tickedTags, type Tag } from './tags';

const TAGS: Tag[] = [
  { id: 1, name: 'Funding', type: 'Tag', childTags: [
    { id: 2, name: 'Skills First', color: '1F6FA8', childTags: [{ id: 3, name: 'Regional', color: '336699' }] },
    { id: 4, name: 'Fee for service', color: '7a3e9d' }
  ] },
  { id: 10, name: 'Follow up', type: 'Tag', childTags: [{ id: 11, name: 'Call back', color: 'c3352a' }, { id: 12, name: 'Urgent', color: 'c3352a' }] },
  { id: 20, name: 'Checklist', type: 'Checklist', childTags: [{ id: 21, name: 'Sent forms' }] },
  { id: 30, name: 'Empty', type: 'Tag', childTags: [] }
];

describe('tags in lists', () => {
  it('lets only real colours through, since they come from a college\'s data and go into a style', () => {
    expect(safeColour('1F6FA8')).toBe('#1f6fa8');
    expect(safeColour('#c3352a')).toBe('#c3352a');
    expect(safeColour('red')).toBeUndefined();
    expect(safeColour('123456; background: url(x)')).toBeUndefined();
    expect(safeColour(null)).toBeUndefined();
  });

  it('reads a row\'s tag colours the way the list service sends them, without repeats or junk', () => {
    expect(rowTagColours('[1f6fa8, c3352a, 1f6fa8]')).toEqual(['#1f6fa8', '#c3352a']);
    expect(rowTagColours('[]')).toEqual([]);
    expect(rowTagColours('[not-a-colour]')).toEqual([]);
    expect(rowTagColours(null)).toEqual([]);
  });

  it('names each colour, including where two tags share one', () => {
    const names = namesByColour(TAGS);
    expect(names.get('#1f6fa8')).toEqual(['Skills First']);
    expect(names.get('#c3352a')).toEqual(['Call back', 'Urgent']);
  });

  it('offers only real tags with something to tick, not checklists or empty groups', () => {
    expect(tagRoots(TAGS).map(tag => tag.name)).toEqual(['Funding', 'Follow up']);
  });

  it('keeps only ticked tags the college has', () => {
    expect(tickedTags('2,11,99,21,x', TAGS)).toEqual([2, 11]);
    expect(tickedTags(null, TAGS)).toEqual([]);
  });

  it('sends one group per top-level tag, as the existing client does, including tags nested deeper', () => {
    expect(tagGroupsFor(TAGS, [3, 4, 12])).toEqual([{ tagIds: [3, 4] }, { tagIds: [12] }]);
    expect(tagGroupsFor(TAGS, [])).toEqual([]);
    expect(tickedNames(TAGS, [3, 12])).toEqual(['Regional', 'Urgent']);
  });

  it('adds the college\'s saved filters as their own group, leaving out any without a name or that clash', () => {
    const builtIn = [{ title: 'Show', filters: [{ name: 'Students', expression: 'isStudent == true' }] }];
    const group = savedFilterGroup([
      { id: 1, name: 'Gippsland postcodes', expression: 'postcode in ("3840")' },
      { id: 2, name: 'Students', expression: 'isStudent == true and x' },
      { id: 3, name: '  ', expression: 'id > 1' },
      { id: 4, name: 'No expression', expression: '' },
      { id: 5, name: 'Gippsland postcodes', expression: 'postcode == "3999"' }
    ], builtIn);
    expect(group).toEqual({ title: 'Saved filters', filters: [{ name: 'Gippsland postcodes', expression: 'postcode in ("3840")' }] });
    expect(savedFilterGroup([], builtIn)).toBeUndefined();
  });
});
