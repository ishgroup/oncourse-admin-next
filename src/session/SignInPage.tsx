import { useEffect, useRef, useState, type FormEvent } from 'react';
import { initialsFor, loadBrand, type Brand } from '../brand';
import { signIn, type Attempt, type Outcome } from './signIn';

type Step = { at: 'details' } | Exclude<Outcome, { step: 'in' } | { step: 'refused' } | { step: 'unreachable' }>;

/**
 * The new client's own sign-in. It covers the everyday path: email and password, the code from an authenticator
 * app, taking over from another session, and accepting the licence. Changing a password and setting up two-step
 * sign-in are left to the existing sign-in page, which this page sends people to with a reason.
 */
export const SignInPage = ({ ended, onSignedIn, brand: fixed }: { ended: boolean; onSignedIn: () => void; brand?: Brand }) => {
  // Whose onCourse this is. It arrives a moment after the page, so the card keeps its shape while it does.
  const [brand, setBrand] = useState<Brand | undefined>(fixed);
  useEffect(() => {
    if (fixed) return;
    const controller = new AbortController();
    void loadBrand(undefined, controller.signal).then(found => { if (!controller.signal.aborted) setBrand(found); });
    return () => controller.abort();
  }, [fixed]);
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [agreed, setAgreed] = useState(false);
  // What the person has already agreed to in this sign-in. The server checks in order, so each answer is kept.
  const [given, setGiven] = useState<Pick<Attempt, 'takeOver' | 'licence' | 'withoutTwoStep'>>({});
  const [step, setStep] = useState<Step>({ at: 'details' });
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const stepKey = 'at' in step ? step.at : step.step;

  // Each new step is announced and focused, so nobody is left on a button that has gone.
  useEffect(() => { if (stepKey !== 'details') heading.current?.focus(); }, [stepKey]);

  const startAgain = () => { setPassword(''); setCode(''); setAgreed(false); setGiven({}); setProblem(''); setStep({ at: 'details' }); };

  const send = async (more: Partial<Attempt> = {}) => {
    if (busy) return;
    const next = { ...given, ...more };
    setBusy(true);
    setProblem('');
    const outcome = await signIn({ login, password, ...next, code: more.code ?? (code || undefined) });
    setBusy(false);
    setGiven({ takeOver: next.takeOver, licence: next.licence, withoutTwoStep: next.withoutTwoStep });
    if (outcome.step === 'in') { setPassword(''); setCode(''); onSignedIn(); return; }
    if (outcome.step === 'refused') { startAgain(); setProblem(outcome.reason); return; }
    if (outcome.step === 'unreachable') { setProblem('onCourse could not be reached, so you are not signed in. Check your connection and try again.'); return; }
    if (outcome.step === 'handoff') setPassword('');
    if (outcome.step === 'code') { setCode(''); if (outcome.wrong) setProblem('That code was not accepted. Codes change every 30 seconds; enter the one showing now.'); }
    setStep(outcome);
  };

  const submitDetails = (event: FormEvent) => {
    event.preventDefault();
    if (!login.trim() || !password) { setProblem('Enter your email address and your password.'); return; }
    void send();
  };
  const submitCode = (event: FormEvent) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(code.trim())) { setProblem('Enter the six digits from your authenticator app.'); return; }
    void send({ code: code.trim() });
  };

  const alert = problem && <p className="banner" role="alert">{problem}</p>;
  const other = <p className="sign-in-foot"><a href="/login">Use the existing onCourse sign-in page</a></p>;
  const base = import.meta.env.BASE_URL;

  return (
    <div className="gate sign-in-page">
      <div className="card gate-card sign-in">
        <div className="sign-in-college">
          {brand?.logo
            ? <img className="sign-in-logo" src={`${base.endsWith('/') ? base : `${base}/`}${brand.logo}`} alt="" />
            : <span className="sign-in-mark" aria-hidden="true">{brand ? initialsFor(brand.name) : 'oC'}</span>}
          <p className="sign-in-college-name">{brand?.name ?? 'onCourse'}</p>
        </div>

        {'at' in step && (
          <>
            <h1>{ended ? 'Your session has ended' : 'Sign in'}</h1>
            {ended && <p className="muted">onCourse signed you out after a period without activity. Nothing was lost. Sign in again to carry on where you were.</p>}
            {alert}
            <form className="sign-in-form" onSubmit={submitDetails} noValidate>
              <div className="user-field">
                <label htmlFor="sign-in-login">Email address</label>
                <input id="sign-in-login" type="text" inputMode="email" autoComplete="username" autoCapitalize="none" spellCheck={false} value={login} onChange={event => setLogin(event.target.value)} />
              </div>
              <div className="user-field">
                <label htmlFor="sign-in-password">Password</label>
                <input id="sign-in-password" type="password" autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} />
              </div>
              <button type="submit" className="button sign-in-button" disabled={busy}>{busy ? 'Signing in' : 'Sign in'}</button>
            </form>
            <details className="sign-in-help">
              <summary>Can't sign in?</summary>
              <p>Forgotten your password? Ask whoever manages onCourse at {brand?.name ?? 'your college'} to reset it. They can also send you a new invitation.</p>
              {other}
            </details>
          </>
        )}

        {'step' in step && step.step === 'code' && (
          <>
            <h1 ref={heading} tabIndex={-1}>Enter your code</h1>
            <p className="muted">Your account uses two-step sign-in. Enter the six digits showing in your authenticator app.</p>
            {alert}
            <form className="sign-in-form" onSubmit={submitCode} noValidate>
              <div className="user-field">
                <label htmlFor="sign-in-code">Six-digit code</label>
                <input id="sign-in-code" className="sign-in-code" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={event => setCode(event.target.value.replace(/\D/g, ''))} />
              </div>
              <button type="submit" className="button sign-in-button" disabled={busy}>{busy ? 'Checking' : 'Continue'}</button>
            </form>
            <p className="sign-in-foot"><button type="button" className="link-button" onClick={startAgain}>Start again</button></p>
          </>
        )}

        {'step' in step && step.step === 'elsewhere' && (
          <>
            <h1 ref={heading} tabIndex={-1}>You are signed in somewhere else</h1>
            <p className="muted">onCourse allows one session at a time. Signing in here signs you out there. Anything not saved in the other session will be lost.</p>
            {alert}
            <p className="form-actions">
              <button type="button" className="button" disabled={busy} onClick={() => void send({ takeOver: true })}>{busy ? 'Signing in' : 'Sign in here instead'}</button>
              <button type="button" className="button button-quiet" disabled={busy} onClick={startAgain}>Cancel</button>
            </p>
          </>
        )}

        {'step' in step && step.step === 'licence' && (
          <>
            <h1 ref={heading} tabIndex={-1}>Licence agreement</h1>
            <p className="muted">The onCourse licence agreement has changed since you last signed in, or you have not accepted it before.</p>
            {step.link ? <p><a href={step.link} target="_blank" rel="noreferrer noopener">Read the licence agreement</a> (opens in a new tab)</p> : <p className="muted">The agreement can be read on the existing sign-in page.</p>}
            {alert}
            <label className="sign-in-check"><input type="checkbox" checked={agreed} onChange={event => setAgreed(event.target.checked)} /> I have read and accept the licence agreement</label>
            <p className="form-actions">
              <button type="button" className="button" disabled={busy || !agreed} onClick={() => void send({ licence: true })}>{busy ? 'Signing in' : 'Accept and sign in'}</button>
              <button type="button" className="button button-quiet" disabled={busy} onClick={startAgain}>Cancel</button>
            </p>
          </>
        )}

        {'step' in step && step.step === 'offer' && (
          <>
            <h1 ref={heading} tabIndex={-1}>Two-step sign-in is not set up</h1>
            <p className="muted">Your account signs in with a password only. Adding a code from an authenticator app makes it much harder for anyone else to sign in as you.</p>
            {alert}
            <p className="form-actions">
              <a className="button" href="/login">Set it up in existing onCourse</a>
              <button type="button" className="button button-quiet" disabled={busy} onClick={() => void send({ withoutTwoStep: true })}>{busy ? 'Signing in' : 'Not now, sign in'}</button>
            </p>
          </>
        )}

        {'step' in step && step.step === 'handoff' && (
          <>
            <h1 ref={heading} tabIndex={-1}>One more step first</h1>
            <p>{step.why}</p>
            <p className="muted">That is done on the existing onCourse sign-in page. When you have finished there, come back to this page.</p>
            <p className="form-actions">
              <a className="button" href="/login">Go to the existing sign-in page</a>
              <button type="button" className="button button-quiet" onClick={startAgain}>Start again</button>
            </p>
          </>
        )}
      </div>
      {brand && <p className="sign-in-product">onCourse</p>}
    </div>
  );
};
