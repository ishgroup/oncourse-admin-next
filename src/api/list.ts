import { apiRequest } from './http';
import { withRetry } from './retry';

export type ColumnType = 'Date' | 'Datetime' | 'Boolean' | 'Money' | 'Percent' | 'Tags';

export interface ListColumn {
  title: string;
  attribute: string;
  type?: ColumnType | null;
  sortable?: boolean;
  visible?: boolean;
  system?: boolean | null;
  /** The stored fields the server sorts by when this column is chosen, where they differ from the column itself. */
  sortFields?: string[] | null;
  // The server sends more about each column (width, prefetches). Unread here, but kept, because a layout is
  // saved whole and the server discards a saved layout whose columns do not match its own.
  [other: string]: unknown;
}

export interface Sorting {
  attribute: string;
  ascending: boolean;
  complexAttribute?: string[] | null;
}

/** A person's saved layout for one record type: their columns, order and widths. Shared with the existing client. */
export interface Layout {
  sortings: Sorting[];
  columns: ListColumn[];
  layout?: unknown;
  filterColumnWidth?: unknown;
  tagsOrder?: unknown;
}

export interface ListRow {
  id: string;
  values: (string | null)[];
}

export interface ListResponse {
  entity: string;
  pageSize: number;
  offset: number;
  /** How many records match. Some lists (the audit trail) are not counted by the service and send none. */
  filteredCount: number | null;
  columns: ListColumn[];
  rows: ListRow[];
  /** The order the records came in: the person's saved order for this record type. */
  sort?: Sorting[];
  layout?: unknown;
  filterColumnWidth?: unknown;
  tagsOrder?: unknown;
}

export interface TagGroup { tagIds: readonly number[] }

export interface ListQuery {
  entity: string;
  search?: string;
  /** Built-in filters, as one expression. */
  filter?: string;
  /** Ticked tags: one group per top-level tag; a record must match every group, and any tag within one. */
  tagGroups?: readonly TagGroup[];
  pageSize: number;
  offset: number;
}

/**
 * One page of any record type, with the columns the server says to show. The server's existing list service, unchanged.
 * It is asked with POST because that is the form that accepts filters; on the server it is a read and saves nothing
 * (EntityApiImpl.getAll, read-only context, release 124.2.2).
 */
export const getList = ({ entity, search, filter, tagGroups, pageSize, offset }: ListQuery, signal?: AbortSignal): Promise<ListResponse> =>
  withRetry(() => apiRequest<ListResponse>(`/list?entity=${encodeURIComponent(entity)}`, {
    method: 'POST',
    body: { pageSize, offset, ...(search ? { search } : {}), ...(filter ? { filter } : {}), ...(tagGroups && tagGroups.length > 0 ? { tagGroups } : {}) },
    signal
  }));

/**
 * Saves the signed-in person's layout for one record type. This is the only way the list service takes a sort
 * order: it sorts by the saved layout, as the existing client does when a heading is clicked. It writes that
 * person's own preference and nothing else (UserPreferenceService.setTableModel, release 124.2.2).
 */
export const saveLayout = (entity: string, layout: Layout, signal?: AbortSignal): Promise<void> =>
  apiRequest<void>(`/list/column?tableModelIdentifier=${encodeURIComponent(entity)}`, { method: 'PUT', body: layout, noAnswer: true, signal });
