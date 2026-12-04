import { API_ROOT, apiRequest } from './http';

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

/** Runs checks a few at a time so signing in does not send dozens of requests at once. */
export const checkListAccess = async (entities: readonly string[], signal?: AbortSignal, concurrency = 6): Promise<Record<string, boolean>> => {
  const unique = [...new Set(entities)];
  const result: Record<string, boolean> = {};
  let next = 0;
  const worker = async () => {
    while (next < unique.length) {
      const entity = unique[next++];
      if (entity === undefined) return;
      result[entity] = await checkAccess(listPathFor(entity), 'GET', signal);
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, unique.length) }, worker));
  return result;
};
