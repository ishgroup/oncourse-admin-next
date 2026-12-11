import { useEffect, useState, type ReactNode } from 'react';
import { getCollegeName } from '../api/college';
import { FULL_CLIENT_PATH } from '../apps';
import { useSession } from '../session/SessionContext';
import './desk-app.css';

/**
 * The frame of the front desk app: the college, who is signed in, a way out, and one link to the full client. There is no menu
 * and no search, because this app has one job. Anything it does not do is one link away in the full client.
 */
export const DeskShell = ({ children }: { children: ReactNode }) => {
  const { state, leave } = useSession();
  const [leaving, setLeaving] = useState<'no' | 'going' | 'failed'>('no');
  const signOutNow = () => { setLeaving('going'); void leave().then(left => setLeaving(left ? 'no' : 'failed')); };
  const [college, setCollege] = useState<string>();
  const signedIn = state.status === 'signed-in';
  useEffect(() => {
    if (!signedIn) return;
    const stop = new AbortController();
    void getCollegeName(stop.signal).then(name => { if (!stop.signal.aborted) setCollege(name); });
    return () => stop.abort();
  }, [signedIn]);
  const userName = state.status === 'signed-in' ? `${state.user.firstName} ${state.user.lastName}`.trim() : '';
  return (
    <div className="desk-app">
      <header className="desk-app-bar">
        <p className="desk-app-brand"><span className="brand-mark" aria-hidden="true">ish</span>onCourse <span className="desk-app-name">Front desk{college && <> · {college}</>}</span></p>
        <div className="desk-app-who">
          {userName && <p className="desk-app-user">Signed in as <strong>{userName}</strong></p>}
          <a className="oc-btn" href={`${FULL_CLIENT_PATH}/`}>Open the full client</a>
          <button type="button" className="oc-btn" disabled={leaving === 'going'} onClick={signOutNow}>{leaving === 'going' ? 'Signing out' : 'Sign out'}</button>
        </div>
      </header>
      {leaving === 'failed' && <p className="banner desk-app-note" role="alert">You are still signed in: onCourse could not be reached. Try again.</p>}
      <main className="desk-app-main" id="main">{children}</main>
    </div>
  );
};
