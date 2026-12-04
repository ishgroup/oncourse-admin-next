import { vi } from 'vitest';

interface FakeServer {
  /**
   * 'in' answers as a signed-in user. 'out' answers the way release 124.2.2 does with no session:
   * 200 with every user field empty. 'expired' answers 401. 'down' fails the connection. 'page' answers with a web page.
   */
  session?: 'in' | 'out' | 'expired' | 'down' | 'page';
  user?: { id: number; firstName: string; lastName: string; login: string };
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
    if (session === 'expired') return json({}, 401);
    if (session === 'out') {
      return url === '/a/v1/login' && method === 'GET'
        ? json({ id: null, firstName: null, lastName: null, login: null })
        : json({}, 401);
    }
    if (url === '/a/v1/login' && method === 'GET') {
      return json(user ?? { id: 7, firstName: 'Alex', lastName: 'Nguyen', login: 'alex' });
    }
    if (url === '/a/v1/access' && method === 'POST') {
      const entity = /entity=(\w+)/.exec(body?.path ?? '')?.[1] ?? '';
      return json({ hasAccess: !denied.includes(entity), cause: '' });
    }
    return json({}, 404);
  }));
  return calls;
};
