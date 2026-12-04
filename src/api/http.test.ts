import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkAccess, checkListAccess, listPathFor } from './access';
import { ApiError, apiRequest } from './http';
import { getCurrentUser } from './session';
import { fakeServer } from '../test-server';

afterEach(() => vi.unstubAllGlobals());

const failureOf = async (work: Promise<unknown>) => {
  try { await work; } catch (error) { return error instanceof ApiError ? error.failure : 'other'; }
  return 'none';
};

describe('talking to the onCourse server', () => {
  it('sends requests to the same address under /a/v1, with the browser session', async () => {
    const calls = fakeServer();
    await getCurrentUser();
    expect(calls[0]).toMatchObject({ url: '/a/v1/login', method: 'GET' });
    expect(vi.mocked(fetch).mock.calls[0]?.[1]).toMatchObject({ credentials: 'same-origin' });
  });

  it('tells apart signed out, unreachable and a page answering instead of the API', async () => {
    fakeServer({ session: 'out' });
    expect(await failureOf(apiRequest('/access', { method: 'POST', body: {} }))).toBe('signed-out');
    fakeServer({ session: 'down' });
    expect(await failureOf(apiRequest('/login'))).toBe('unavailable');
    fakeServer({ session: 'page' });
    expect(await failureOf(apiRequest('/login'))).toBe('unavailable');
  });

  it('does not treat the current-user path as proof of sign-in, because it answers for anyone', async () => {
    fakeServer({ session: 'out' });
    expect(await getCurrentUser()).toEqual({ firstName: '', lastName: '' });
    expect(await failureOf(checkAccess(listPathFor('Course'), 'GET'))).toBe('signed-out');
    fakeServer();
    expect(await getCurrentUser()).toEqual({ firstName: 'Alex', lastName: 'Nguyen' });
  });

  it('asks the server about a path and treats anything but a clear yes as no', async () => {
    fakeServer({ denied: ['Invoice'] });
    expect(await checkAccess(listPathFor('Course'), 'GET')).toBe(true);
    expect(await checkAccess(listPathFor('Invoice'), 'GET')).toBe(false);
  });

  it('checks each record type once however many functions share it', async () => {
    const calls = fakeServer({ denied: ['Contact'] });
    const result = await checkListAccess(['Contact', 'Contact', 'Course', 'Contact']);
    expect(result).toEqual({ Contact: false, Course: true });
    expect(calls.filter(call => call.url === '/a/v1/access')).toHaveLength(2);
  });
});
