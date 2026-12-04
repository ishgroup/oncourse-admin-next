import { API_ROOT, ApiError, apiRequest } from './http';
import { withRetry } from './retry';

interface PermissionResponse {
  hasAccess?: unknown;
}

/** Path the server uses to decide whether a user may list records of one type. */
export const listPathFor = (entity: string): string => `${API_ROOT}/list/plain?entity=${entity}`;

/** Asks the server whether the signed-in user may call a path. The server remains the judge on every real request. */
export const checkAccess = async (path: string, method: 'GET' | 'POST' | 'PUT' | 'DELETE', signal?: AbortSignal): Promise<boolean> => {
  const response = await apiRequest<PermissionResponse>('/access', { method: 'POST', body: { path, method }, signal });
  return response.hasAccess === true;
};

/**
 * Asks about each record type once, a few at a time. A check that gets no clear answer is left out of the
 * result, which callers treat as "not known" and therefore shown; the server still judges every real request.
 * Being signed out is the one failure passed on, since nothing else can proceed.
 */
export const checkListAccess = async (entities: readonly string[], signal?: AbortSignal, concurrency = 6): Promise<Record<string, boolean>> => {
  const unique = [...new Set(entities)];
  const result: Record<string, boolean> = {};
  let next = 0;
  const worker = async () => {
    while (next < unique.length) {
      const entity = unique[next++];
      if (entity === undefined) return;
      try {
        result[entity] = await withRetry(() => checkAccess(listPathFor(entity), 'GET', signal));
      } catch (error) {
        if (error instanceof ApiError && error.failure === 'signed-out') throw error;
        if (signal?.aborted) throw error;
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, unique.length) }, worker));
  return result;
};
