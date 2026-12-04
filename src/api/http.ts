/** Every request goes to the onCourse server on the same address, under /a/v1. The server holds the session. */
export const API_ROOT = '/a/v1';

export type ApiFailure = 'signed-out' | 'forbidden' | 'unavailable' | 'rejected';

export class ApiError extends Error {
  constructor(readonly failure: ApiFailure, readonly status: number | undefined, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

const failureFor = (status: number): ApiFailure => {
  if (status === 401) return 'signed-out';
  if (status === 403) return 'forbidden';
  if (status >= 500 || status === 404) return 'unavailable';
  return 'rejected';
};

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  /** True for a request that saves something and is answered with no data. */
  noAnswer?: boolean;
  signal?: AbortSignal;
}

export const apiRequest = async <T>(path: string, { method = 'GET', body, signal, noAnswer = false }: RequestOptions = {}): Promise<T> => {
  let response: Response;
  try {
    response = await fetch(`${API_ROOT}${path}`, {
      method,
      signal,
      credentials: 'same-origin',
      headers: { Accept: 'application/json', ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) })
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiError('unavailable', undefined, 'onCourse could not be reached');
  }

  if (!response.ok) {
    throw new ApiError(failureFor(response.status), response.status, `onCourse answered ${response.status}`);
  }

  if (noAnswer) return undefined as T;

  // A page instead of data means something other than the onCourse API answered.
  if (!(response.headers.get('content-type') ?? '').includes('json')) {
    throw new ApiError('unavailable', response.status, 'onCourse did not answer with data');
  }

  return (await response.json()) as T;
};
