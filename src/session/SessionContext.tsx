import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { checkAccess, checkAsks, checkListAccess, listPathFor } from '../api/access';
import { API_ROOT } from '../api/http';
import { withRetry } from '../api/retry';
import { ApiError, SIGNED_OUT_EVENT } from '../api/http';
import { getCurrentUser, type CurrentUser } from '../api/session';
import { signOut } from './signIn';
import { askKey, FUNCTION_ACCESS, LIST_ENTITY } from '../registry/functions.access';
import type { FunctionEntry } from '../registry';

export type SessionState =
  | { status: 'checking' }
  /** `ended` is true when a session that was open here has run out, rather than nobody having signed in. */
  | { status: 'signed-out'; ended?: boolean }
  | { status: 'unavailable' }
  | { status: 'signed-in'; user: CurrentUser; listAccess: Readonly<Record<string, boolean>> };

interface SessionValue {
  state: SessionState;
  retry: () => void;
  /** Ends the session on the server, then shows the sign-in page. Says so if the server could not be reached. */
  leave: () => Promise<boolean>;
  /** False only when the server has said the user may not list the record type behind a function. */
  canOpen: (entry: FunctionEntry) => boolean;
  /** Whether the server says this person may enrol. Undefined until it has answered. */
  canEnrol: boolean | undefined;
  /**
   * True for a front-line role: it may enrol and may not see the banking. Such a person lands on the front
   * desk and gets a short menu. It only shapes the menu; the server decides what they may actually do.
   */
  deskFirst: boolean;
}

/** Where the answer about enrolling is kept among the remembered answers. It is not a record type. */
const ENROL = 'checkout:save';

// Which lists the server last said this person may open. Kept for the browser session only, to avoid a blank
// wait on every page load. It affects what the menu shows, never what the server allows.
// They are kept with the name of the person they were given for. Someone else signing in on the same screen (through
// the existing client, say, which does not clear them) must never start from the last person's answers.
const ACCESS_KEY = 'oncourse-next.listAccess.v2';

const recallAccess = (who: string): Record<string, boolean> => {
  try {
    const parsed: unknown = JSON.parse(sessionStorage.getItem(ACCESS_KEY) ?? '{}');
    if (typeof parsed !== 'object' || parsed === null) return {};
    const { who: keptFor, access } = parsed as { who?: unknown; access?: unknown };
    if (keptFor !== who || typeof access !== 'object' || access === null) return {};
    return Object.fromEntries(Object.entries(access).filter((pair): pair is [string, boolean] => typeof pair[1] === 'boolean'));
  } catch {
    return {};
  }
};
const rememberAccess = (who: string, access: Readonly<Record<string, boolean>>): void => {
  try { sessionStorage.setItem(ACCESS_KEY, JSON.stringify({ who, access })); } catch { /* storage may be unavailable; the client works without it */ }
};
const forgetAccess = (): void => {
  try { sessionStorage.removeItem(ACCESS_KEY); } catch { /* as above */ }
};

const SessionContext = createContext<SessionValue | undefined>(undefined);

export const SessionProvider = ({ children }: { children: ReactNode }) => {
  const [state, setState] = useState<SessionState>({ status: 'checking' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setState({ status: 'checking' });
    (async () => {
      try {
        // The permission path is protected: the server answers 401 there when nobody is signed in.
        // One check decides signed in or out, and the client opens as soon as it answers.
        const entities = Object.values(LIST_ENTITY);
        const first = entities[0] ?? 'CourseClass';
        const [firstAllowed, user] = await Promise.all([
          withRetry(() => checkAccess(listPathFor(first), 'GET', controller.signal)),
          withRetry(() => getCurrentUser(controller.signal)).catch(() => ({ firstName: '', lastName: '' }))
        ]);
        // Answers remembered from earlier in this browser session fill in until the fresh ones arrive.
        const who = `${user.firstName} ${user.lastName}`;
        const remembered = { ...recallAccess(who), [first]: firstAllowed };
        setState({ status: 'signed-in', user, listAccess: remembered });

        // The remaining answers only decide which menu entries to hide, and the server judges every real
        // request anyway, so they are fetched without holding the screen back.
        const [rest, asked, enrol] = await Promise.all([
          checkListAccess(entities.slice(1), controller.signal),
          checkAsks(Object.values(FUNCTION_ACCESS).map(ask => ({ key: askKey(ask), ...ask })), controller.signal),
          withRetry(() => checkAccess(`${API_ROOT}/checkout/submitPayment`, 'POST', controller.signal)).catch(error => { if (error instanceof ApiError && error.failure === 'signed-out') throw error; return undefined; })
        ]);
        if (controller.signal.aborted) return;
        const listAccess = { ...remembered, ...rest, ...asked, ...(enrol === undefined ? {} : { [ENROL]: enrol }) };
        rememberAccess(who, listAccess);
        setState({ status: 'signed-in', user, listAccess });
      } catch (error) {
        if (controller.signal.aborted) return;
        const signedOut = error instanceof ApiError && error.failure === 'signed-out';
        if (signedOut) forgetAccess();
        // Once the client is open, a failed refresh of the remaining answers is not a reason to close it.
        setState(current => signedOut ? { status: 'signed-out' } : current.status === 'signed-in' ? current : { status: 'unavailable' });
      }
    })();
    return () => controller.abort();
  }, [attempt]);

  // A session can run out while the client is open. Say so at once, rather than leave a screen that looks live.
  useEffect(() => {
    const onSignedOut = () => setState(current => {
      if (current.status !== 'signed-in') return current;
      forgetAccess();
      return { status: 'signed-out', ended: true };
    });
    window.addEventListener(SIGNED_OUT_EVENT, onSignedOut);
    return () => window.removeEventListener(SIGNED_OUT_EVENT, onSignedOut);
  }, []);

  const retry = useCallback(() => setAttempt(value => value + 1), []);
  const leave = useCallback(async () => {
    const left = await signOut();
    if (left) { forgetAccess(); setState({ status: 'signed-out' }); }
    return left;
  }, []);

  const value = useMemo<SessionValue>(() => ({
    state,
    retry,
    leave,
    canOpen: entry => {
      if (state.status !== 'signed-in') return false;
      const entity = LIST_ENTITY[entry.key];
      if (entity !== undefined && state.listAccess[entity] === false) return false;
      const ask = FUNCTION_ACCESS[entry.key];
      return ask === undefined || state.listAccess[askKey(ask)] !== false;
    },
    canEnrol: state.status === 'signed-in' ? state.listAccess[ENROL] : undefined,
    deskFirst: state.status === 'signed-in' && state.listAccess[ENROL] === true && state.listAccess.Banking === false
  }), [state, retry, leave]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
};

export const useSession = (): SessionValue => {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession must be used inside SessionProvider');
  return value;
};
