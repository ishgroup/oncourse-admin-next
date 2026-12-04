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
}

export interface ListRow {
  id: string;
  values: (string | null)[];
}

export interface ListResponse {
  entity: string;
  pageSize: number;
  offset: number;
  filteredCount: number;
  columns: ListColumn[];
  rows: ListRow[];
}

export interface ListQuery {
  entity: string;
  search?: string;
  /** Built-in filters, as one expression. */
  filter?: string;
  pageSize: number;
  offset: number;
}

/**
 * One page of any record type, with the columns the server says to show. The server's existing list service, unchanged.
 * It is asked with POST because that is the form that accepts filters; on the server it is a read and saves nothing
 * (EntityApiImpl.getAll, read-only context, release 124.2.2).
 */
export const getList = ({ entity, search, filter, pageSize, offset }: ListQuery, signal?: AbortSignal): Promise<ListResponse> =>
  withRetry(() => apiRequest<ListResponse>(`/list?entity=${encodeURIComponent(entity)}`, {
    method: 'POST',
    body: { pageSize, offset, ...(search ? { search } : {}), ...(filter ? { filter } : {}) },
    signal
  }));
