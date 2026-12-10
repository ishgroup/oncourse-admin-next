import type { Tag } from '../lists/tags';

/** One group of tags as the editor shows it: its rule for this record type and every tag inside it, however deep. */
export interface TagChoiceGroup {
  id: number;
  name: string;
  /** The server refuses a save with no tag from this group. */
  needed: boolean;
  /** The server refuses a save with more than one tag from this group. */
  onlyOne: boolean;
  tags: { id: number; name: string }[];
}

const inside = (tag: Tag, trail: string[] = []): { id: number; name: string }[] =>
  (tag.childTags ?? []).flatMap(child => [{ id: child.id, name: [...trail, child.name].join(' / ') }, ...inside(child, [...trail, child.name])]);

/**
 * The tag groups a record of this type may carry. Checklists are left out: they are ticked off, not chosen, and have
 * their own screen. A group itself is never a choice (the server refuses a record tagged with a group).
 */
export const tagGroupsFor = (entity: string, groups: Tag[]): TagChoiceGroup[] =>
  groups.filter(group => (group.type ?? 'Tag') === 'Tag').map(group => {
    const rule = (group.requirements ?? []).find(requirement => requirement.type === entity);
    return { id: group.id, name: group.name, needed: rule?.mandatory === true, onlyOne: rule?.limitToOneTag === true, tags: inside(group) };
  }).filter(group => group.tags.length > 0);

/** The tags on the record, by group, for showing. Groups with none are left out. */
export const chosenByGroup = (groups: TagChoiceGroup[], ids: number[]): { name: string; tags: string[] }[] =>
  groups.map(group => ({ name: group.name, tags: group.tags.filter(tag => ids.includes(tag.id)).map(tag => tag.name) })).filter(group => group.tags.length > 0);

/** What the server would refuse, said before sending: a needed group with no tag, or a one-only group with several. */
export const tagProblems = (groups: TagChoiceGroup[], ids: number[]): Record<number, string> => {
  const problems: Record<number, string> = {};
  for (const group of groups) {
    const count = group.tags.filter(tag => ids.includes(tag.id)).length;
    if (group.needed && count === 0) problems[group.id] = `Choose a tag from ${group.name}.`;
    else if (group.onlyOne && count > 1) problems[group.id] = `Choose only one tag from ${group.name}.`;
  }
  return problems;
};

/**
 * The record's tags after the change. Tags the editor does not show (checklist items, or a tag from a group this
 * user cannot see) stay exactly where they were; a tag still chosen keeps its place; a new one goes on the end.
 */
export const tagsAfter = (groups: TagChoiceGroup[], before: number[], chosen: number[]): number[] => {
  const offered = new Set(groups.flatMap(group => group.tags.map(tag => tag.id)));
  const kept = before.filter(id => !offered.has(id) || chosen.includes(id));
  return [...kept, ...chosen.filter(id => offered.has(id) && !kept.includes(id))];
};
