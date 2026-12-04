export interface Filter {
  /** The name shown, and the name used in addresses. The same names as the existing client. */
  name: string;
  /** What it selects, in the server's search language. */
  expression: string;
  /** True when the existing screen starts with this filter on. */
  usual?: boolean;
}

export interface FilterGroup {
  title: string;
  filters: readonly Filter[];
}

const all = (groups: readonly FilterGroup[]): Filter[] => groups.flatMap(group => group.filters);

/** The filters a list starts with: the same ones the existing screen starts with. */
export const usualFilters = (groups: readonly FilterGroup[]): string[] => all(groups).filter(filter => filter.usual).map(filter => filter.name);

/**
 * The filters an existing-client address asks for, such as /contact?filter=@Students.
 * Read the way the existing client reads it: "@" and "_" become spaces and the name must then match exactly.
 * (So "@Self_paced_classes" does not select "Self-paced classes" there, and does not here.)
 */
export const filtersFromLegacyPath = (legacyPath: string, groups: readonly FilterGroup[]): string[] | undefined => {
  const query = legacyPath.split('?')[1];
  const asked = query === undefined ? null : new URLSearchParams(query).get('filter');
  if (asked === null) return undefined;
  const names = asked.replace(/[@_]/g, ' ').split(',').map(name => name.trim());
  return all(groups).filter(filter => names.includes(filter.name)).map(filter => filter.name);
};

/**
 * Which filters are on, from the page address. No value means the list's starting filters;
 * an empty value means the person turned them all off.
 */
export const activeFilters = (param: string | null, starting: readonly string[], groups: readonly FilterGroup[]): string[] => {
  if (param === null) return [...starting];
  const known = new Set(all(groups).map(filter => filter.name));
  return param.split(',').filter(name => known.has(name));
};

export const sameFilters = (a: readonly string[], b: readonly string[]): boolean =>
  a.length === b.length && [...a].sort().join(',') === [...b].sort().join(',');

/**
 * The expression sent to the server. Within a group, any filter that is on may match; across groups, all must.
 * Built exactly as the existing client builds it, so the same boxes ticked give the same records.
 */
export const buildFilter = (groups: readonly FilterGroup[], active: readonly string[]): string | undefined => {
  const on = new Set(active);
  const parts = groups
    .map(group => {
      const expressions = group.filters.filter(filter => on.has(filter.name)).map(filter => `(${filter.expression})`);
      const joined = expressions.join(' or ');
      return expressions.length > 1 ? `( ${joined} )` : joined;
    })
    .filter(part => part.trim());
  return parts.length > 0 ? parts.join(' and ') : undefined;
};
