import { vi } from 'vitest';

interface FakeServer {
  /**
   * How the stand-in behaves, matching release 124.2.2 as observed on the Gippsland demo:
   * 'in'   signed in. The current-user path gives first and last name only; the permission path answers.
   * 'out'  nobody signed in. The current-user path still answers 200, with empty names; the permission path answers 401.
   * 'down' the connection fails. 'page' a web page answers in place of the API.
   */
  session?: 'in' | 'out' | 'down' | 'page';
  user?: { firstName: string; lastName: string };
  /** Record types the user may not list. */
  denied?: readonly string[];
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

/** Stands in for the onCourse server in tests. Returns the list of calls made. */
export const fakeServer = ({ session = 'in', user, denied = [] }: FakeServer = {}) => {
  const calls: { url: string; method: string; body?: unknown }[] = [];
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = init?.method ?? 'GET';
    const body = typeof init?.body === 'string' ? JSON.parse(init.body) as { path?: string } : undefined;
    calls.push({ url, method, body });
    if (session === 'down') throw new TypeError('Failed to fetch');
    if (session === 'page') return new Response('<html></html>', { status: 200, headers: { 'content-type': 'text/html' } });
    if (url === '/a/v1/login' && method === 'GET') {
      const name = session === 'in' ? user ?? { firstName: 'Alex', lastName: 'Nguyen' } : { firstName: null, lastName: null };
      return json({ id: null, login: null, email: null, ...name });
    }
    if (session === 'out') return json({ message: 'Unauthorized', status: '401' }, 401);
    if (url === '/a/v1/access' && method === 'POST') {
      const entity = /entity=(\w+)/.exec(body?.path ?? '')?.[1] ?? '';
      return json({ hasAccess: !denied.includes(entity), cause: '' });
    }
    return json({}, 404);
  }));
  return calls;
};
