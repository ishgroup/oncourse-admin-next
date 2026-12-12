import { describe, expect, it } from 'vitest';
import { chosenByGroup, tagGroupsFor, tagProblems, tagsAfter } from './tagRules';

const GROUPS = [
  { id: 1, name: 'Study mode', type: 'Tag', requirements: [{ type: 'Course', mandatory: true, limitToOneTag: true }, { type: 'CourseClass', mandatory: false, limitToOneTag: false }], childTags: [{ id: 11, name: 'On campus' }, { id: 12, name: 'Online' }] },
  { id: 2, name: 'Department', type: 'Tag', requirements: [{ type: 'Course', mandatory: false, limitToOneTag: false }], childTags: [{ id: 21, name: 'Hospitality', childTags: [{ id: 211, name: 'Coffee' }] }, { id: 22, name: 'Care' }] },
  { id: 3, name: 'Before a class runs', type: 'Checklist', requirements: [{ type: 'Course' }], childTags: [{ id: 31, name: 'Room booked' }] },
  { id: 4, name: 'Empty group', type: 'Tag', requirements: [{ type: 'Course' }], childTags: [] }
];

describe('the tag groups a record may carry', () => {
  const groups = tagGroupsFor('Course', GROUPS);
  it('leaves out checklists and groups with nothing in them', () => {
    expect(groups.map(group => group.name)).toEqual(['Study mode', 'Department']);
  });
  it('reads the rule for this record type, not another', () => {
    expect(groups[0]).toMatchObject({ needed: true, onlyOne: true });
    expect(tagGroupsFor('CourseClass', GROUPS)[0]).toMatchObject({ needed: false, onlyOne: false });
  });
  it('offers every tag inside a group, however deep, and never the group itself', () => {
    expect(groups[1]?.tags).toEqual([{ id: 21, name: 'Hospitality' }, { id: 211, name: 'Hospitality / Coffee' }, { id: 22, name: 'Care' }]);
  });
  it('shows the tags on a record by group', () => {
    expect(chosenByGroup(groups, [12, 211, 31])).toEqual([{ name: 'Study mode', tags: ['Online'] }, { name: 'Department', tags: ['Hospitality / Coffee'] }]);
  });
});

describe('what the server would refuse', () => {
  const groups = tagGroupsFor('Course', GROUPS);
  it('a needed group with no tag', () => { expect(tagProblems(groups, [22])).toEqual({ 1: 'Choose a tag from Study mode.' }); });
  it('several tags from a one-only group', () => { expect(tagProblems(groups, [11, 12])).toEqual({ 1: 'Choose only one tag from Study mode.' }); });
  it('nothing when the rules are met', () => { expect(tagProblems(groups, [11, 21, 22])).toEqual({}); });
});

describe('the tags to send', () => {
  const groups = tagGroupsFor('Course', GROUPS);
  it('keeps a checklist item and an unseen tag where they were', () => {
    expect(tagsAfter(groups, [31, 11, 999], [12])).toEqual([31, 999, 12]);
  });
  it('keeps the order of tags still chosen and adds new ones at the end', () => {
    expect(tagsAfter(groups, [22, 11], [11, 21, 22])).toEqual([22, 11, 21]);
  });
  it('is unchanged when nothing was changed', () => {
    expect(tagsAfter(groups, [31, 11, 22], [11, 22])).toEqual([31, 11, 22]);
  });
});
