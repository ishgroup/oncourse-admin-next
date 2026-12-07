import type { ColumnType, Layout, ListColumn, ListResponse, Sorting } from '../api/list';

export interface ShownColumn {
  title: string;
  attribute: string;
  type: ColumnType | undefined;
  /** Position of this column's value within each row. */
  valueIndex: number;
  /** True when the server can put the list in this column's order. */
  sortable: boolean;
}

// Tag and checklist colours are not columns of their own: tags are drawn beside each record's name.
const NOT_YET_SHOWN = new Set(['tagColors', 'checklistsColor']);

/**
 * Which columns to draw, and where each one's value sits in a row.
 * A row carries one value for every column that is visible or marked 'system', in column order.
 */
export const shownColumns = (columns: readonly ListColumn[]): ShownColumn[] => {
  const shown: ShownColumn[] = [];
  let valueIndex = 0;
  for (const column of columns) {
    if (!column.visible && !column.system) continue;
    if (column.visible && !NOT_YET_SHOWN.has(column.attribute)) {
      shown.push({ title: column.title, attribute: column.attribute, type: column.type ?? undefined, valueIndex, sortable: column.sortable === true });
    }
    valueIndex++;
  }
  return shown;
};

/** Where a column's value sits in each row, or -1 when the row does not carry it. Counted as `shownColumns` counts. */
export const valueIndexOf = (columns: readonly ListColumn[], attribute: string): number => {
  let valueIndex = 0;
  for (const column of columns) {
    if (!column.visible && !column.system) continue;
    if (column.attribute === attribute) return valueIndex;
    valueIndex++;
  }
  return -1;
};

/**
 * Which shown column carries the link to the record: the first one that tells rows apart.
 * A column of dates, amounts or yes/no is skipped, and so is one where most rows say the same thing
 * (every invoice's Type is "Invoice"). With nothing better, the first column is used.
 */
export const linkColumn = (columns: readonly ShownColumn[], rows: readonly { values: readonly (string | null)[] }[]): number => {
  const identifying = columns.findIndex(column => {
    if (column.type !== undefined) return false;
    const values = rows.map(row => row.values[column.valueIndex]).filter((value): value is string => !!value);
    if (values.length < rows.length) return false;
    return new Set(values).size > rows.length / 2;
  });
  return identifying === -1 ? 0 : identifying;
};

const dateTime = new Intl.DateTimeFormat('en-AU', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
const dayOnly = new Intl.DateTimeFormat('en-AU', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const timeOnly = new Intl.DateTimeFormat('en-AU', { hour: 'numeric', minute: '2-digit' });
const dateOnly = new Intl.DateTimeFormat('en-AU', { day: 'numeric', month: 'short', year: 'numeric' });
const money = new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD' });

/** Turns a value from the server into what a person reads. Anything unrecognised is shown as it came. */
/** Where an enrolment or invoice came from, which the service sends as a bare lower-case word. */
const SOURCES: Record<string, string> = { office: 'Office', web: 'Website' };

export const formatCell = (value: string | null | undefined, type: ColumnType | undefined, title?: string): string => {
  if (value === null || value === undefined || value === '') return '';
  if (title === 'Source' && SOURCES[value]) return SOURCES[value];
  switch (type) {
    case 'Boolean':
      return value === 'true' ? 'Yes' : value === 'false' ? 'No' : value;
    case 'Money': {
      const amount = Number(value);
      return Number.isFinite(amount) ? money.format(amount) : value;
    }
    case 'Percent': {
      const fraction = Number(value);
      return Number.isFinite(fraction) ? `${fraction}%` : value;
    }
    case 'Datetime': {
      const at = new Date(value);
      return Number.isNaN(at.getTime()) ? value : dateTime.format(at);
    }
    case 'Date': {
      const on = new Date(value);
      return Number.isNaN(on.getTime()) ? value : dateOnly.format(on);
    }
    default:
      return value;
  }
};

export interface CellView {
  /** The value as a person reads it. */
  text: string;
  /** A second, lesser line: the time under a date. */
  detail?: string;
  /** True for values that say "nothing here" (no, zero dollars, not set), so the eye can pass over them. */
  quiet: boolean;
}

/** How one value is laid out in a list: the same words as formatCell, split for scanning down a column. */
export const cellView = (value: string | null | undefined, type: ColumnType | undefined, title?: string): CellView => {
  const text = formatCell(value, type, title);
  if (text === '') return { text, quiet: true };
  if (type === 'Datetime') {
    const at = new Date(value ?? '');
    if (!Number.isNaN(at.getTime())) return { text: dayOnly.format(at), detail: timeOnly.format(at), quiet: false };
  }
  const quiet = (type === 'Boolean' && value === 'false')
    || ((type === 'Money' || type === 'Percent') && Number(value) === 0)
    || text.trim().toLowerCase() === 'not set';
  return { text, quiet };
};

/** Columns holding amounts and counts line up on the right, so figures can be compared down the column. */
export const isFigure = ({ attribute, type }: Pick<ShownColumn, 'attribute' | 'type'>): boolean =>
  type === 'Money' || type === 'Percent' || /(Count|Left|Capacity|Hours|Used|_sold|Score)$/.test(attribute);

/**
 * Builds the server's search expression from what a person typed: a match on any of the named fields.
 * Quotes and backslashes are escaped so typed text can never change the meaning of the expression.
 */
export const buildSearch = (typed: string, attributes: readonly string[]): string | undefined => {
  const text = typed.trim();
  if (!text || attributes.length === 0) return undefined;
  const quoted = `"${text.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
  return attributes.map(attribute => `${attribute} ~ ${quoted}`).join(' or ');
};

export interface PageSummary {
  from: number;
  to: number;
  /** Undefined when the service did not count the matches. */
  total: number | undefined;
  hasPrevious: boolean;
  hasNext: boolean;
}

/**
 * Where this page sits in the whole list. When the service sends no count, a full page is taken to mean there
 * may be more, and a short one to be the last.
 */
export const pageSummary = ({ offset, rows, filteredCount }: Pick<ListResponse, 'offset' | 'rows' | 'filteredCount'>, pageSize = rows.length): PageSummary => {
  const counted = typeof filteredCount === 'number';
  return {
    from: rows.length === 0 ? 0 : offset + 1,
    to: offset + rows.length,
    total: counted ? filteredCount : rows.length === 0 && offset === 0 ? 0 : undefined,
    hasPrevious: offset > 0,
    hasNext: counted ? offset + rows.length < filteredCount : rows.length > 0 && rows.length >= pageSize
  };
};

/** A moment as a person reads it: the day, and the time of day. Undefined when the value is not a date. */
export const whenParts = (value: string | null | undefined): { day: string; time: string } | undefined => {
  if (!value) return undefined;
  const at = new Date(value);
  return Number.isNaN(at.getTime()) ? undefined : { day: dayOnly.format(at), time: timeOnly.format(at) };
};

export const formatMoney = (amount: number | null | undefined): string =>
  amount === null || amount === undefined || !Number.isFinite(amount) ? '' : money.format(amount);

export type SortState = 'ascending' | 'descending' | 'none';

/** How the list is ordered by this column right now. Only the first saved ordering counts. */
export const sortState = (sort: readonly Sorting[] | undefined, attribute: string): SortState => {
  const first = sort?.[0];
  if (!first || first.attribute !== attribute) return 'none';
  return first.ascending ? 'ascending' : 'descending';
};

/**
 * The order a click on a heading asks for. The first click gives the order people expect for that kind of
 * column: newest first for dates, A to Z for words, lowest first for numbers. A second click reverses it.
 */
export const nextSort = (sort: readonly Sorting[] | undefined, column: Pick<ListColumn, 'attribute' | 'type' | 'sortFields'>): Sorting => {
  const now = sortState(sort, column.attribute);
  const isDate = column.type === 'Date' || column.type === 'Datetime';
  const ascending = now === 'none' ? !isDate : now === 'descending';
  return { attribute: column.attribute, ascending, complexAttribute: column.sortFields ?? [] };
};

/**
 * The layout to save so the list comes back in a new order. Everything else about the layout is sent back
 * exactly as it came, so the person's columns and widths are untouched.
 */
export const layoutWithSort = (response: Pick<ListResponse, 'columns' | 'layout' | 'filterColumnWidth' | 'tagsOrder'>, sorting: Sorting): Layout => ({
  sortings: [sorting],
  columns: response.columns,
  layout: response.layout,
  filterColumnWidth: response.filterColumnWidth,
  tagsOrder: response.tagsOrder
});

/**
 * A note as staff wrote it, without what the system left in it: a line break stored as the two characters "/n",
 * and the word "null" standing alone where a value was missing.
 */
export const tidyNote = (note: string | null | undefined): string => (note ?? '')
  .replace(/\s*\/n\s*/g, '\n')
  .split('\n').map(line => line.trim()).filter(line => line.toLowerCase() !== 'null')
  .join('\n').trim();
