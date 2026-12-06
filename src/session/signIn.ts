import { API_ROOT } from '../api/http';

/**
 * Signing in, through the existing onCourse sign-in service. The password is sent to that service and nowhere
 * else, over the same connection as everything else. It is held in memory only while a sign-in is under way,
 * and is never stored, logged or put in an address.
 */
export interface Attempt {
  login: string;
  password: string;
  /** The six digits from an authenticator app, when the server has asked for them. */
  code?: string;
  /** True once the person has agreed to sign out their other session. */
  takeOver?: boolean;
  /** True once the person has accepted the licence agreement the server asked about. */
  licence?: boolean;
  /** True once the person has chosen to carry on without setting up two-step sign-in. */
  withoutTwoStep?: boolean;
}

export type Outcome =
  | { step: 'in' }
  /** The sign-in was refused outright. `reason` is the server's own sentence where it gave one. */
  | { step: 'refused'; reason: string }
  | { step: 'code'; wrong: boolean }
  | { step: 'elsewhere' }
  | { step: 'licence'; link: string | null }
  | { step: 'offer' }
  /** Something this page does not do. The existing sign-in page does it. */
  | { step: 'handoff'; why: string }
  | { step: 'unreachable' };

export const signInBody = (attempt: Attempt) => ({
  login: attempt.login.trim(),
  password: attempt.password,
  eulaAccess: attempt.licence === true,
  ...(attempt.takeOver ? { kickOut: true } : {}),
  ...(attempt.withoutTwoStep ? { skipTfa: true } : {}),
  ...(attempt.code && /^\d{6}$/.test(attempt.code.trim()) ? { token: Number(attempt.code.trim()) } : {})
});

const HANDOFF: Readonly<Record<string, string>> = {
  'Forced password update': 'Your password must be changed before you can sign in.',
  'Password outdated': 'Your password has expired and must be changed.',
  'Weak password': 'Your password no longer meets the rules for this college and must be changed.',
  'TFA required': 'Two-step sign-in must be set up for your account before you can sign in.'
};

/** What the server's answer means for the person signing in. An answer that is not understood is never a success. */
export const readAnswer = (ok: boolean, answer: unknown): Outcome => {
  const body = answer && typeof answer === 'object' ? answer as { loginStatus?: unknown; errorMessage?: unknown; eulaUrl?: unknown } : {};
  const status = typeof body.loginStatus === 'string' ? body.loginStatus : '';
  const said = typeof body.errorMessage === 'string' && body.errorMessage.trim() ? body.errorMessage.trim() : '';
  if (ok && status === 'Login successful') return { step: 'in' };
  if (status === 'Invalid credentials') return { step: 'refused', reason: said === 'Invalid email / password' || !said ? 'That email and password do not match.' : said };
  if (status === 'Too many users') return { step: 'refused', reason: 'Your college has reached its limit of people signed in at once. Try again when someone has signed out.' };
  if (status === 'Token required') return { step: 'code', wrong: false };
  if (status === 'Invalid or expired token') return { step: 'code', wrong: true };
  if (status === 'Concurrent sessions found') return { step: 'elsewhere' };
  if (status === 'Eula required') return { step: 'licence', link: typeof body.eulaUrl === 'string' && body.eulaUrl.startsWith('https://') ? body.eulaUrl : null };
  if (status === 'TFA optional') return { step: 'offer' };
  if (status in HANDOFF) return { step: 'handoff', why: HANDOFF[status] ?? '' };
  return { step: 'unreachable' };
};

export const signIn = async (attempt: Attempt): Promise<Outcome> => {
  try {
    const response = await fetch(`${API_ROOT}/login`, {
      method: 'PUT', credentials: 'same-origin', cache: 'no-store',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify(signInBody(attempt))
    });
    return readAnswer(response.ok, await response.json().catch(() => null));
  } catch {
    return { step: 'unreachable' };
  }
};

/** Ends the session on the server. True when the server confirmed it. */
export const signOut = async (): Promise<boolean> => {
  try {
    return (await fetch(`${API_ROOT}/logout`, { method: 'PUT', credentials: 'same-origin', headers: { Accept: 'application/json' } })).ok;
  } catch {
    return false;
  }
};
