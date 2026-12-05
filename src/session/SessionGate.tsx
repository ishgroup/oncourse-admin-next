import type { ReactNode } from 'react';
import { useSession } from './SessionContext';

const Notice = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="gate">
    <div className="card gate-card">
      <div className="brand" style={{ padding: 0 }}>onCourse</div>
      <h1>{title}</h1>
      {children}
    </div>
  </div>
);

/** Nothing in the client is shown until the server has confirmed who is signed in. */
export const SessionGate = ({ children }: { children: ReactNode }) => {
  const { state, retry } = useSession();

  if (state.status === 'checking') {
    return <Notice title="Checking your sign-in"><p className="muted" role="status">One moment.</p></Notice>;
  }
  if (state.status === 'signed-out') {
    return (
      <Notice title={state.ended ? 'Your session has ended' : 'You are not signed in'}>
        <p className="muted">{state.ended ? 'onCourse signed you out after a period without activity. Nothing was lost. Sign in again, then come back to this page.' : 'Sign in to onCourse, then come back to this page.'}</p>
        <a className="button" href="/login">Sign in to onCourse</a>
      </Notice>
    );
  }
  if (state.status === 'unavailable') {
    return (
      <Notice title="onCourse could not be reached">
        <p className="muted">Nothing has been lost. Check your connection and try again.</p>
        <button type="button" className="button" onClick={retry}>Try again</button>
      </Notice>
    );
  }
  return <>{children}</>;
};
