import { apiRequest } from './http';

export interface CurrentUser {
  firstName: string;
  lastName: string;
}

const text = (value: unknown): string => (typeof value === 'string' ? value : '');

/**
 * The name of the person signed in. On release 124.2.2 this path answers 200 for anyone, signed in or not,
 * and carries only the first and last name (every other field, including id, is empty). It therefore
 * cannot be used to decide whether someone is signed in: that is done with a protected path (see SessionContext).
 */
export const getCurrentUser = async (signal?: AbortSignal): Promise<CurrentUser> => {
  const raw = await apiRequest<Record<string, unknown> | null>('/login', { signal });
  return { firstName: text(raw?.firstName), lastName: text(raw?.lastName) };
};
