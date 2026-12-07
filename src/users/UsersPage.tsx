import { useEffect, useId, useState, type FormEvent } from 'react';
import { ApiError } from '../api/http';
import { areaByKey } from '../registry';
import { Band } from '../shell/Band';
import { addUser, getCentres, getRoles, getUsers, newUserProblems, type Centre, type NewUser, type Role, type StaffUser } from './api';

type Loaded =
  | { status: 'loading' }
  | { status: 'closed' }
  | { status: 'failed' }
  | { status: 'ready'; users: StaffUser[]; roles: Role[]; centres: Centre[] };

type Step =
  | { at: 'list' }
  | { at: 'form' }
  | { at: 'confirming' }
  | { at: 'saving' }
  | { at: 'done'; name: string; email: string; role: string }
  | { at: 'refused'; reason: string }
  | { at: 'unknown'; email: string };

const BLANK: NewUser = { firstName: '', lastName: '', email: '', roleId: null, centreId: null };

const when = (value: string | null): string => {
  if (!value) return 'Not yet';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Not yet' : date.toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' });
};

export const UsersPage = () => {
  const area = areaByKey('setup');
  const [loaded, setLoaded] = useState<Loaded>({ status: 'loading' });
  const [reads, setReads] = useState(0);
  const [step, setStep] = useState<Step>({ at: 'list' });
  const [form, setForm] = useState<NewUser>(BLANK);
  const [checked, setChecked] = useState(false);
  const ids = useId();

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([getUsers(controller.signal), getRoles(controller.signal), getCentres(controller.signal).catch(() => [] as Centre[])]).then(
      ([users, roles, centres]) => setLoaded({ status: 'ready', users, roles, centres }),
      (error: unknown) => {
        if (controller.signal.aborted) return;
        setLoaded(error instanceof ApiError && error.failure === 'forbidden' ? { status: 'closed' } : { status: 'failed' });
      }
    );
    return () => controller.abort();
  }, [reads]);

  if (!area) return null;
  const band = <Band area={area} title="Users" action={<a className="button button-quiet" href="/security/settings">Roles and security in existing onCourse</a>} />;

  if (loaded.status === 'loading') return <>{band}<div className="page"><p className="muted" role="status">Reading the users.</p></div></>;
  if (loaded.status === 'closed') return <>{band}<div className="page"><p className="banner" role="alert">Your role does not include managing users. Ask whoever manages onCourse at your college.</p></div></>;
  if (loaded.status === 'failed') return <>{band}<div className="page"><p className="banner" role="alert">The users could not be read. <button type="button" className="link-button" onClick={() => { setLoaded({ status: 'loading' }); setReads(count => count + 1); }}>Try again</button></p></div></>;

  const { users, roles, centres } = loaded;
  const roleName = (id: number | null) => roles.find(role => role.id === id)?.name ?? 'No role';
  // With one site to bank to there is nothing to choose, so it is filled in.
  const filled: NewUser = { ...form, centreId: form.centreId ?? (centres.length === 1 ? centres[0]?.id ?? null : null) };
  const problems = newUserProblems(filled, users);
  const blocked = Object.keys(problems).length > 0;
  const fullName = `${filled.firstName.trim()} ${filled.lastName.trim()}`.trim();
  const set = <K extends keyof NewUser>(key: K, value: NewUser[K]) => setForm(current => ({ ...current, [key]: value }));
  const back = () => { setForm(BLANK); setChecked(false); setStep({ at: 'list' }); };
  const reread = () => setReads(count => count + 1);

  const review = (event: FormEvent) => { event.preventDefault(); setChecked(true); if (!blocked) setStep({ at: 'confirming' }); };

  const save = () => {
    if (blocked || step.at === 'saving') return;
    setStep({ at: 'saving' });
    addUser(filled).then(
      () => { setStep({ at: 'done', name: fullName, email: filled.email.trim(), role: roleName(filled.roleId) }); setForm(BLANK); setChecked(false); reread(); },
      (error: unknown) => {
        // A refusal is certain: nothing was saved. Anything else may have been saved before the answer was lost.
        if (error instanceof ApiError && (error.failure === 'rejected' || error.failure === 'forbidden')) setStep({ at: 'refused', reason: error.detail ?? 'onCourse refused and gave no reason.' });
        else { setStep({ at: 'unknown', email: filled.email.trim() }); reread(); }
      }
    );
  };

  const field = (key: 'firstName' | 'lastName' | 'email', label: string, type: 'text' | 'email', hint?: string) => {
    const problem = checked ? problems[key] : undefined;
    return (
      <div className="user-field">
        <label htmlFor={`${ids}-${key}`}>{label}</label>
        {hint && <span className="muted" id={`${ids}-${key}-hint`}>{hint}</span>}
        <input id={`${ids}-${key}`} type={type} value={form[key]} autoComplete="off" spellCheck={false} onChange={event => set(key, event.target.value)}
          aria-invalid={problem ? true : undefined} aria-describedby={[hint && `${ids}-${key}-hint`, problem && `${ids}-${key}-problem`].filter(Boolean).join(' ') || undefined} />
        {problem && <span className="user-problem" id={`${ids}-${key}-problem`}>{problem}</span>}
      </div>
    );
  };
  const locked = step.at === 'confirming' || step.at === 'saving';

  return (
    <>
      {band}
      <div className="page users">
        <p className="lede">The people who can sign in to onCourse at your college, and the role each has. A role decides what a person may see and do.</p>

        {step.at === 'done' && (
          <section className="card user-outcome" aria-labelledby={`${ids}-done`}>
            <h2 id={`${ids}-done`}>{step.name} has been added</h2>
            <p>onCourse is emailing an invitation to <strong>{step.email}</strong>. They choose their own password from that email, then sign in with their email address as {step.role}.</p>
            <p className="form-actions"><button type="button" className="button" onClick={() => setStep({ at: 'form' })}>Add another user</button><button type="button" className="button button-quiet" onClick={back}>Done</button></p>
          </section>
        )}
        {step.at === 'unknown' && (
          <p className="banner" role="alert">onCourse did not answer, so it is not known whether the user was added. Check the list below for {step.email} before trying again. <button type="button" className="link-button" onClick={back}>Close</button></p>
        )}

        {(step.at === 'list' || step.at === 'unknown') && (
          <p><button type="button" className="button" onClick={() => setStep({ at: 'form' })}>Add a user</button></p>
        )}

        {(step.at === 'form' || locked || step.at === 'refused') && (
          <section className="card" aria-labelledby={`${ids}-add`}>
            <h2 id={`${ids}-add`}>Add a user</h2>
            <p className="muted">onCourse emails the person an invitation. They set their own password; you never see it.</p>
            {step.at === 'refused' && <p className="banner" role="alert"><strong>Nothing was saved.</strong> {step.reason}</p>}
            <form className="user-form" onSubmit={review} noValidate>
              <fieldset disabled={locked}>
                <legend className="visually-hidden">The new user</legend>
                {field('firstName', 'First name', 'text')}
                {field('lastName', 'Last name', 'text')}
                {field('email', 'Email address', 'email', 'They sign in with this, and the invitation goes here.')}
                <div className="user-field">
                  <label htmlFor={`${ids}-role`}>Role</label>
                  <select id={`${ids}-role`} value={form.roleId ?? ''} onChange={event => set('roleId', event.target.value === '' ? null : Number(event.target.value))} aria-invalid={checked && problems.roleId ? true : undefined} aria-describedby={checked && problems.roleId ? `${ids}-role-problem` : undefined}>
                    <option value="">Choose a role</option>
                    {roles.map(role => <option key={role.id} value={role.id}>{role.name}</option>)}
                  </select>
                  {checked && problems.roleId && <span className="user-problem" id={`${ids}-role-problem`}>{problems.roleId}</span>}
                </div>
                {centres.length !== 1 && (
                  <div className="user-field">
                    <label htmlFor={`${ids}-centre`}>Banks cash and cheques to</label>
                    {centres.length === 0
                      ? <span className="user-problem" id={`${ids}-centre-problem`}>No site is marked as an administration centre, and a user needs one. Mark a site in existing onCourse first.</span>
                      : (
                        <select id={`${ids}-centre`} value={form.centreId ?? ''} onChange={event => set('centreId', event.target.value === '' ? null : Number(event.target.value))} aria-invalid={checked && problems.centreId ? true : undefined}>
                          <option value="">Choose a site</option>
                          {centres.map(centre => <option key={centre.id} value={centre.id}>{centre.name}</option>)}
                        </select>
                      )}
                    {checked && centres.length > 0 && problems.centreId && <span className="user-problem">{problems.centreId}</span>}
                  </div>
                )}
              </fieldset>
              {!locked && <p className="form-actions"><button type="submit" className="button">Check and add</button><button type="button" className="button button-quiet" onClick={back}>Cancel</button></p>}
            </form>
            {locked && (
              <div className="desk-confirm" role="group" aria-label="Check before you confirm">
                <h3>Check before you confirm</h3>
                <ul>
                  <li>{fullName} will be able to sign in to onCourse as {roleName(filled.roleId)}.</li>
                  <li>onCourse will email an invitation to {filled.email.trim()}.</li>
                  <li>They will not be an administrator. That can only be given in existing onCourse.</li>
                </ul>
                <p className="form-actions">
                  <button type="button" className="button" disabled={step.at === 'saving'} onClick={save}>{step.at === 'saving' ? 'Adding' : 'Add user and send invitation'}</button>
                  <button type="button" className="button button-quiet" disabled={step.at === 'saving'} onClick={() => setStep({ at: 'form' })}>Go back</button>
                </p>
              </div>
            )}
          </section>
        )}

        <section className="card users-list" aria-labelledby={`${ids}-list`}>
          <h2 id={`${ids}-list`}>{users.length} {users.length === 1 ? 'user' : 'users'}</h2>
          <div className="users-table" tabIndex={0} role="region" aria-label="Users, scrolls sideways on a narrow screen">
            <table className="roll-table">
              <thead><tr><th scope="col">Name</th><th scope="col">Email</th><th scope="col">Role</th><th scope="col">Last signed in</th><th scope="col">Status</th></tr></thead>
              <tbody>
                {users.map(user => (
                  <tr key={user.id}>
                    <th scope="row">{user.name}</th>
                    <td>{user.email}</td>
                    <td>{user.administrator ? 'Administrator' : roleName(user.roleId)}</td>
                    <td className="when">{when(user.lastSignedIn)}</td>
                    <td className="short">{user.active ? 'Can sign in' : 'Turned off'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="muted">To change a person's role, turn a user off, or reset a password, use <a href="/security/settings">Security in existing onCourse</a>.</p>
        </section>
      </div>
    </>
  );
};
