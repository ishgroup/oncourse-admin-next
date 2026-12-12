import { apiRequest } from '../api/http';
import type { TagGroup } from '../api/list';
import type { Filter, FilterGroup } from './filters';

/** One tag as the tag service gives it. Only what is read here. */
export interface Tag {
  id: number;
  name: string;
  color?: string | null;
  type?: string | null;
  childTags?: Tag[] | null;
  /** On a group only: the record types it applies to, and the rule for each. */
  requirements?: { type?: string | null; mandatory?: boolean | null; limitToOneTag?: boolean | null }[] | null;
}

/** One saved (custom) filter as the filter service gives it. */
export interface SavedFilter {
  id: number;
  name?: string | null;
  expression: string;
  showForCurrentOnly?: boolean | null;
}

/** The college's tags for one record type: the existing tag service, unchanged (GET /tag/list). */
export const getTags = (entity: string, signal?: AbortSignal): Promise<Tag[]> =>
  apiRequest<Tag[]>(`/tag/list?entityName=${encodeURIComponent(entity)}`, { signal });

/** The college's saved filters for one record type: the existing filter service, unchanged (GET /filter). */
export const getSavedFilters = (entity: string, signal?: AbortSignal): Promise<SavedFilter[]> =>
  apiRequest<SavedFilter[]>(`/filter?entity=${encodeURIComponent(entity)}`, { signal });

/**
 * A colour as text from a record, or nothing. Only six hex digits are let through: a colour comes from
 * a college's own data and is put into a style, so anything else is dropped rather than trusted.
 */
export const safeColour = (value: string | null | undefined): string | undefined => {
  const colour = (value ?? '').trim().replace(/^#/, '');
  return /^[0-9a-f]{6}$/i.test(colour) ? `#${colour.toLowerCase()}` : undefined;
};

/** A row's tag colours, from the list's Tags column ("[ff0000, 00aa00]"), in order, without repeats. */
export const rowTagColours = (value: string | null | undefined): string[] => {
  const colours = (value ?? '').replace(/[[\]]/g, '').split(',').map(safeColour).filter((colour): colour is string => colour !== undefined);
  return [...new Set(colours)];
};

/** Real tags only: the tag service may also send checklists, which are not tags to filter by here. */
const isTag = (tag: Tag): boolean => !tag.type || tag.type === 'Tag';

/** Every tag below a top-level tag, depth first, with how deep it sits (1 for a direct child). */
export const tagsBelow = (root: Tag): { tag: Tag; depth: number }[] => {
  const out: { tag: Tag; depth: number }[] = [];
  const walk = (tags: readonly Tag[] | null | undefined, depth: number) => {
    for (const tag of tags ?? []) {
      out.push({ tag, depth });
      walk(tag.childTags, depth + 1);
    }
  };
  walk(root.childTags, 1);
  return out;
};

/** The top-level tags that have something to tick. */
export const tagRoots = (tags: readonly Tag[]): Tag[] => tags.filter(tag => isTag(tag) && (tag.childTags?.length ?? 0) > 0);

/** Which tag names a colour stands for, so a coloured mark can be read in words. */
export const namesByColour = (tags: readonly Tag[]): Map<string, string[]> => {
  const names = new Map<string, string[]>();
  for (const root of tags.filter(isTag)) {
    for (const { tag } of [{ tag: root }, ...tagsBelow(root)]) {
      const colour = safeColour(tag.color);
      if (!colour) continue;
      names.set(colour, [...(names.get(colour) ?? []), tag.name]);
    }
  }
  return names;
};

/** The ticked tag ids in a page address ("t=12,15"), keeping only ids the college has. */
export const tickedTags = (param: string | null, tags: readonly Tag[]): number[] => {
  if (!param) return [];
  const known = new Set(tagRoots(tags).flatMap(root => tagsBelow(root).map(({ tag }) => tag.id)));
  return [...new Set(param.split(',').map(Number).filter(id => known.has(id)))];
};

/**
 * Ticked tags as the list service takes them, the way the existing client sends them: one group for each
 * top-level tag with something ticked below it. A record must match every group, and any tag within a group.
 */
export const tagGroupsFor = (tags: readonly Tag[], ticked: readonly number[]): TagGroup[] => {
  const on = new Set(ticked);
  return tagRoots(tags)
    .map(root => ({ tagIds: tagsBelow(root).map(({ tag }) => tag.id).filter(id => on.has(id)) }))
    .filter(group => group.tagIds.length > 0);
};

/** Names of the ticked tags, for saying what the list is narrowed to. */
export const tickedNames = (tags: readonly Tag[], ticked: readonly number[]): string[] => {
  const on = new Set(ticked);
  return tagRoots(tags).flatMap(root => tagsBelow(root).filter(({ tag }) => on.has(tag.id)).map(({ tag }) => tag.name));
};

/**
 * The college's saved filters as one more group of filters, titled as the existing client titles it.
 * A saved filter with no name, or with the name of a filter already on the list, is left out, because
 * filters are told apart by name in the page address.
 */
export const savedFilterGroup = (saved: readonly SavedFilter[], existing: readonly FilterGroup[]): FilterGroup | undefined => {
  const taken = new Set(existing.flatMap(group => group.filters.map(filter => filter.name)));
  const filters: Filter[] = [];
  for (const item of saved) {
    const name = item.name?.trim();
    if (!name || taken.has(name) || !item.expression?.trim()) continue;
    taken.add(name);
    filters.push({ name, expression: item.expression });
  }
  return filters.length > 0 ? { title: 'Saved filters', filters } : undefined;
};
