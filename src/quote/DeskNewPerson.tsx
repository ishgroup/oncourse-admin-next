import { useId, useMemo, useState, type FormEvent } from 'react';
import { ApiError } from '../api/http';
import { addPerson, BLANK_PERSON, findLikely, newPersonProblems, type Likely, type NewPerson } from '../people/api';
import { FullLink } from '../shell/FullLink';
import type { QuotePerson } from './api';
import { reachProblem } from './deskRules';

type Step =
  | { at: 'form' }
  | { at: 'checking' }
  /** People already in onCourse who may be this person; null when the check could not be run. */
  | { at: 'review'; likely: Likely[] | null }
  | { at: 'saving' }
  | { at: 'refused'; reason: string }
  | { at: 'unknown' };

/**
 * Adds someone new at the front desk with a name and a mobile or an email, then hands them to the enrolment.
 * It uses the full client's own rules, duplicate check and save (src/people/api.ts): nothing is stated about the
 * person beyond what was typed. Anyone who may already be in onCourse is shown first, to be chosen instead.
 */
export const DeskNewPerson = ({ onPerson, onClose }: { onPerson: (person: QuotePerson) => void; onClose: () => void }) => {
  const ids = useId();
  const today = useMemo(() => new Date(), []);
  const [form, setForm] = useState<NewPerson>(BLANK_PERSON);
  const [checked, setChecked] = useState(false);
  const [step, setStep] = useState<Step>({ at: 'form' });
  // The full form needs only a name. The desk also needs a way to reach them (the design system's rule for a walk-in).
  const reach = reachProblem(form.mobile, form.email);
  const problems = { ...newPersonProblems(form, today), ...(reach ? { mobile: reach } : {}) };
  const name = `${form.firstName.trim()} ${form.lastName.trim()}`.trim();
  const busy = step.at === 'checking' || step.at === 'saving';
  const set = (key: 'firstName' | 'lastName' | 'mobile' | 'email', value: string) => { setForm(current => ({ ...current, [key]: value })); if (step.at !== 'form') setStep({ at: 'form' }); };

  const save = () => {
    setStep({ at: 'saving' });
    addPerson(form).then(
      id => onPerson({ id, name, email: form.email.trim() || null }),
      (error: unknown) => {
        // A refusal is certain: nothing was saved. Anything else may have been saved before the answer was lost.
        if (error instanceof ApiError && (error.failure === 'rejected' || error.failure === 'forbidden')) setStep({ at: 'refused', reason: error.failure === 'forbidden' ? 'Your role does not include adding people.' : error.detail ?? 'onCourse did not say why.' });
        else setStep({ at: 'unknown' });
      }
    );
  };
  const look = (event: FormEvent) => {
    event.preventDefault();
    setChecked(true);
    if (Object.keys(problems).length > 0 || busy) return;
    setStep({ at: 'checking' });
    // Nobody like them: add straight away. Someone like them, or a check that could not run: show that first.
    findLikely(form).then(likely => { if (likely.length === 0) save(); else setStep({ at: 'review', likely }); }, () => setStep({ at: 'review', likely: null }));
  };

  const field = (key: 'firstName' | 'lastName' | 'mobile' | 'email', label: string, more: { type?: string; complete: string; optional?: boolean }) => {
    const problem = checked ? problems[key] : undefined;
    return (
      <div className="oc-field">
        <label htmlFor={`${ids}-${key}`}>{label}{more.optional && <span className="edit-optional"> (optional)</span>}</label>
        <input className="oc-input" id={`${ids}-${key}`} type={more.type ?? 'text'} autoComplete={more.complete} spellCheck={false} value={form[key]} disabled={busy || step.at === 'unknown'} onChange={event => set(key, event.target.value)}
          aria-invalid={problem ? true : undefined} aria-describedby={problem ? `${ids}-${key}-problem` : undefined} />
        {problem && <p className="oc-error" id={`${ids}-${key}-problem`}>{problem}</p>}
      </div>
    );
  };

  return (
    <form className="desk-new-person" aria-label="Add a new person" onSubmit={look} noValidate>
      <div className="desk-new-fields">
        {field('firstName', 'First name', { complete: 'off' })}
        {field('lastName', 'Last name', { complete: 'off' })}
        {field('mobile', 'Mobile', { type: 'tel', complete: 'off' })}
        {field('email', 'Email', { type: 'email', complete: 'off' })}
      </div>
      {step.at === 'review' && (
        <div className="desk-new-likely" role="group" aria-label="Already in onCourse?">
          {step.likely === null
            ? <p className="banner" role="alert">onCourse could not be searched for someone with this name, so a duplicate cannot be ruled out.</p>
            : (
              <>
                <p><strong>{step.likely.length === 1 ? 'Someone with this name is already in onCourse.' : 'People with this name are already in onCourse.'}</strong> Choose them if it is the same person.</p>
                <ul className="plain-list finder-results">
                  {step.likely.map(person => (
                    <li key={person.id}>
                      <span><strong>{person.name}</strong> <span className="quiet">{[person.mobile, person.email, person.suburb].filter(Boolean).join(' · ') || 'No contact details'}</span></span>
                      <button type="button" className="button button-quiet" onClick={() => onPerson({ id: person.id, name: person.name, email: person.email })}>Choose<span className="visually-hidden"> {person.name}</span></button>
                    </li>
                  ))}
                </ul>
              </>
            )}
        </div>
      )}
      {step.at === 'refused' && <p className="banner" role="alert">Nothing was saved. {step.reason}</p>}
      {step.at === 'unknown' && <p className="banner" role="alert">onCourse did not answer, so it is not known whether {name} was added. Search for them above before adding them again.</p>}
      <p className="desk-actions">
        {step.at === 'review'
          ? <button type="button" className="oc-btn oc-btn--primary" onClick={save}>{step.likely === null ? `Add ${name} anyway` : `None of these: add ${name}`}</button>
          : step.at !== 'unknown' && <button type="submit" className="oc-btn oc-btn--primary" disabled={busy}>{step.at === 'checking' ? 'Checking…' : step.at === 'saving' ? 'Adding…' : 'Add and choose'}</button>}
        <button type="button" className="oc-btn" disabled={busy} onClick={onClose}>{step.at === 'unknown' ? 'Close' : 'Cancel'}</button>
      </p>
      <p className="muted">Need an address or date of birth as well? Use <FullLink to="/people/new">the full form</FullLink>.</p>
    </form>
  );
};
