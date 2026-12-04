import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { checkAccess, checkListAccess, listPathFor } from '../api/access';
import { withRetry } from '../api/retry';
import { ApiError } from '../api/http';
import { getCurrentUser, type CurrentUser } from '../api/session';
import { LIST_ENTITY } from '../registry/functions.access';
import type { FunctionEntry } from '../registry';

export type SessionState =
  | { status: 'checking' }
  | { status: 'signed-out' }
  | { status: 'unavailable' }
  | { status: 'signed-in'; user: CurrentUser; listAccess: Readonly<Record<string, boolean>> };

interface SessionValue {
  state: SessionState;
  retry: () => void;
  /** False only when the server has said the user may not list the record type behind a function. */
  canOpen: (entry: FunctionEntry) => boolean;
}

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
        // One check decides signed in or out; a brief loss of connection is retried before giving up.
        const entities = Object.values(LIST_ENTITY);
        const first = entities[0] ?? 'CourseClass';
        const firstAllowed = await withRetry(() => checkAccess(listPathFor(first), 'GET', controller.signal));
        const [rest, user] = await Promise.all([
          checkListAccess(entities.slice(1), controller.signal),
          withRetry(() => getCurrentUser(controller.signal)).catch(() => ({ firstName: '', lastName: '' }))
        ]);
        const listAccess = { ...rest, [first]: firstAllowed };
        setState({ status: 'signed-in', user, listAccess });
      } catch (error) {
        if (controller.signal.aborted) return;
        setState({ status: error instanceof ApiError && error.failure === 'signed-out' ? 'signed-out' : 'unavailable' });
      }
    })();
    return () => controller.abort();
  }, [attempt]);

  const retry = useCallback(() => setAttempt(value => value + 1), []);

  const value = useMemo<SessionValue>(() => ({
    state,
    retry,
    canOpen: entry => {
      if (state.status !== 'signed-in') return false;
      const entity = LIST_ENTITY[entry.key];
      return entity === undefined || state.listAccess[entity] !== false;
    }
  }), [state, retry]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
};

export const useSession = (): SessionValue => {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession must be used inside SessionProvider');
  return value;
};
