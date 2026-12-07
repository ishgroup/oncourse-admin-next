import { useId, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ApiError } from '../api/http';
import { areaByKey } from '../registry';
import { useSession } from '../session/SessionContext';
import { Band } from '../shell/Band';
import { addPerson, BLANK_PERSON, findLikely, newPersonProblems, type Likely, type NewPerson } from './api';

type Step =
  | { at: 'form' }
  | { at: 'checking' }
  | { at: 'review'; likely: Likely[] | null }
  | { at: 'saving'; likely: Likely[] | null }
  | { at: 'done'; id: number; name: string; student: boolean }
  | { at: 'refused'; reason: string }
  | { at: 'unknown' };

const TEXT: readonly { key: 'firstName' | 'lastName' | 'email' | 'mobile' | 'street' | 'suburb' | 'state' | 'postcode'; label: string; type?: string; complete: string; optional?: boolean }[] = [
  { key: 'firstName', label: 'First name', complete: 'off' },
  { key: 'lastName', label: 'Last name', complete: 'off' },
  { key: 'email', label: 'Email address', type: 'email', complete: 'off', optional: true },
  { key: 'mobile', label: 'Mobile phone', type: 'tel', complete: 'off', optional: true }
];
const ADDRESS: typeof TEXT = [
  { key: 'street', label: 'Street', complete: 'off', optional: true },
  { key: 'suburb', label: 'Suburb', complete: 'off', optional: true },
  { key: 'state', label: 'State', complete: 'off', optional: true },
  { key: 'postcode', label: 'Postcode', complete: 'off', optional: true }
];

/**
 * Adds a person who is not in onCourse yet. Before anything is saved it looks for people who may be the same,
 * because a duplicate costs more to undo than it does to avoid.
 */
export const AddPersonPage = () => {
  const area = areaByKey('people');
  const { canEnrol } = useSession();
  const [form, setForm] = useState<NewPerson>(BLANK_PERSON);
  const [step, setStep] = useState<Step>({ at: 'form' });
  const [checked, setChecked] = useState(false);
  const ids = useId();
  const today = useMemo(() => new Date(), []);
  if (!area) return null;

  const problems = newPersonProblems(form, today);
  const blocked = Object.keys(problems).length > 0;
  const name = `${form.firstName.trim()} ${form.lastName.trim()}`.trim();
  const locked = step.at === 'checking' || step.at === 'review' || step.at === 'saving';
  const set = <K extends keyof NewPerson>(key: K, value: NewPerson[K]) => setForm(current => ({ ...current, [key]: value }));

  const look = (event: FormEvent) => {
    event.preventDefault();
    setChecked(true);
    if (blocked) return;
    setStep({ at: 'checking' });
    // If the look-up fails the person can still be added, and is told the check did not happen.
    findLikely(form).then(likely => setStep({ at: 'review', likely }), () => setStep({ at: 'review', likely: null }));
  };

  const save = () => {
    if (step.at !== 'review') return;
    setStep({ at: 'saving', likely: step.likely });
    addPerson(form).then(
      id => { setStep({ at: 'done', id, name, student: form.student }); setForm(BLANK_PERSON); setChecked(false); },
      (error: unknown) => {
        // A refusal is certain: nothing was saved. Anything else may have been saved before the answer was lost.
        if (error instanceof ApiError && (error.failure === 'rejected' || error.failure === 'forbidden')) setStep({ at: 'refused', reason: error.failure === 'forbidden' ? 'Your role does not include adding people.' : error.detail ?? 'onCourse refused and gave no reason.' });
        else setStep({ at: 'unknown' });
      }
    );
  };

  const input = (item: typeof TEXT[number]) => {
    const problem = checked ? problems[item.key] : undefined;
    return (
      <div className="user-field" key={item.key}>
        <label htmlFor={`${ids}-${item.key}`}>{item.label}{item.optional && <span className="muted"> (optional)</span>}</label>
        <input id={`${ids}-${item.key}`} type={item.type ?? 'text'} autoComplete={item.complete} spellCheck={false} value={form[item.key]} onChange={event => set(item.key, event.target.value)}
          aria-invalid={problem ? true : undefined} aria-describedby={problem ? `${ids}-${item.key}-problem` : undefined} />
        {problem && <span className="user-problem" id={`${ids}-${item.key}-problem`}>{problem}</span>}
      </div>
    );
  };
  const likely = step.at === 'review' || step.at === 'saving' ? step.likely : undefined;

  return (
    <>
      <Band area={area} title="Add a person" within={{ title: 'Contacts', to: '/list/contacts' }} />
      <div className="page add-person">
        {step.at === 'done' ? (
          <section className="card user-outcome" aria-labelledby={`${ids}-done`}>
            <h2 id={`${ids}-done`}>{step.name} has been added</h2>
            <p className="form-actions">
              {step.student && canEnrol !== false && <Link className="button" to={`/desk?contact=${step.id}`}>Enrol them at the front desk</Link>}
              <Link className="button button-quiet" to={`/list/contacts/${step.id}`}>Open their record</Link>
              <button type="button" className="button button-quiet" onClick={() => setStep({ at: 'form' })}>Add another person</button>
            </p>
          </section>
        ) : (
          <section className="card" aria-labelledby={`${ids}-new`}>
            <h2 id={`${ids}-new`}>The new person</h2>
            <p className="muted">Only a name is needed to start. Everything else can be added to their record later.</p>
            {step.at === 'refused' && <p className="banner" role="alert"><strong>Nothing was saved.</strong> {step.reason}</p>}
            {step.at === 'unknown' && <p className="banner" role="alert">onCourse did not answer, so it is not known whether {name || 'the person'} was added. <Link to="/list/contacts">Look for them in Contacts</Link> before trying again.</p>}
            <form className="user-form" onSubmit={look} noValidate>
              <fieldset disabled={locked}>
                <legend className="visually-hidden">The new person</legend>
                {TEXT.map(input)}
                <div className="user-field">
                  <label htmlFor={`${ids}-born`}>Date of birth<span className="muted"> (optional)</span></label>
                  <input id={`${ids}-born`} type="date" value={form.birthDate} onChange={event => set('birthDate', event.target.value)} aria-invalid={checked && problems.birthDate ? true : undefined} />
                  {checked && problems.birthDate && <span className="user-problem">{problems.birthDate}</span>}
                </div>
                {ADDRESS.map(input)}
                <label className="sign-in-check"><input type="checkbox" checked={form.student} onChange={event => set('student', event.target.checked)} /> <span>This person is a student<span className="muted"> (needed before they can be enrolled)</span></span></label>
              </fieldset>
              {!locked && <p className="form-actions"><button type="submit" className="button">Check and add</button><Link className="button button-quiet" to="/list/contacts">Cancel</Link></p>}
            </form>
            {step.at === 'checking' && <p className="muted" role="status">Looking for anyone who may be the same person.</p>}
            {likely !== undefined && (
              <div className="desk-confirm" role="group" aria-label="Check before you add">
                <h3>Check before you add</h3>
                {likely === null && <p>The check for an existing record could not be made. Search Contacts yourself first if you are not sure.</p>}
                {likely && likely.length === 0 && <p>No one with this name{form.email.trim() ? ' or email' : ''} is in onCourse.</p>}
                {likely && likely.length > 0 && (
                  <>
                    <p><strong>{likely.length === 1 ? 'Someone who may be the same person is' : `${likely.length} people who may be the same person are`} already in onCourse.</strong> Adding a duplicate splits their history in two.</p>
                    <ul className="plain-list">
                      {likely.map(person => <li key={person.id}><Link to={`/list/contacts/${person.id}`}>{person.name}</Link> <span className="quiet">{[person.email, person.mobile, person.suburb].filter(Boolean).join(' · ')}</span></li>)}
                    </ul>
                  </>
                )}
                <p className="form-actions">
                  <button type="button" className="button" disabled={step.at === 'saving'} onClick={save}>{step.at === 'saving' ? 'Adding' : likely && likely.length > 0 ? `None of these: add ${name}` : `Add ${name}`}</button>
                  <button type="button" className="button button-quiet" disabled={step.at === 'saving'} onClick={() => setStep({ at: 'form' })}>Go back</button>
                </p>
              </div>
            )}
          </section>
        )}
      </div>
    </>
  );
};
