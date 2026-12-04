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
  pageSize: number;
  offset: number;
}

/** One page of any record type, with the columns the server says to show. The server's existing list service, unchanged. */
export const getList = ({ entity, search, pageSize, offset }: ListQuery, signal?: AbortSignal): Promise<ListResponse> => {
  const params = new URLSearchParams({ entity, pageSize: String(pageSize), offset: String(offset) });
  if (search) params.set('search', search);
  return withRetry(() => apiRequest<ListResponse>(`/list?${params.toString()}`, { signal }));
};
