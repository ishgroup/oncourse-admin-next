import { ApiError, apiRequest } from './http';

export interface CurrentUser {
  id: number;
  firstName: string;
  lastName: string;
  login: string;
}

const text = (value: unknown): string => (typeof value === 'string' ? value : '');

/** The signed-in user, from the server's existing "current user" path. Fails as 'signed-out' when there is no session. */
export const getCurrentUser = async (signal?: AbortSignal): Promise<CurrentUser> => {
  const raw = await apiRequest<Record<string, unknown>>('/login', { signal });
  if (typeof raw !== 'object' || raw === null) {
    throw new ApiError('unavailable', 200, 'onCourse did not describe the current user');
  }
  // With no session the server answers 200 with every field empty, not 401 (seen on release 124.2.2).
  if (raw.id === null || raw.id === undefined) {
    throw new ApiError('signed-out', 200, 'No one is signed in');
  }
  if (typeof raw.id !== 'number') {
    throw new ApiError('unavailable', 200, 'onCourse did not describe the current user');
  }
  return { id: raw.id, firstName: text(raw.firstName), lastName: text(raw.lastName), login: text(raw.login) };
};
