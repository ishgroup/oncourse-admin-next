import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { Button, System } from '../ui';
import { changesFrom, failureStep, type SaveStep, type Whole } from './save';
import './save.css';

/** One field a person may change. `problem` says what stops it being saved, or nothing. */
export interface EditField {
  key: string;
  label: string;
  kind?: 'text' | 'email' | 'tel' | 'date' | 'datetime' | 'number' | 'textarea' | 'select' | 'yesno';
  options?: readonly { value: string; label: string }[];
  optional?: boolean;
  hint?: string;
  problem?: (value: string, all: Readonly<Record<string, string>>) => string | undefined;
}

/** A field's value as the form holds it: always text, so an empty box is ''. */
export const asText = (value: unknown): string => value === null || value === undefined ? '' : typeof value === 'boolean' ? (value ? 'yes' : 'no') : String(value);

const two = (part: number): string => String(part).padStart(2, '0');

/** A moment from the server as the browser's date-and-time box wants it: local time, to the minute. '' when there is none or it cannot be read. */
export const localStamp = (value: unknown): string => {
  if (typeof value !== 'string' || value === '') return '';
  const at = new Date(value);
  return Number.isNaN(at.getTime()) ? '' : `${at.getFullYear()}-${two(at.getMonth() + 1)}-${two(at.getDate())}T${two(at.getHours())}:${two(at.getMinutes())}`;
};

/** What the form shows for a field. A date and time is shown in local time; everything else as its own text. */
export const textFor = (field: EditField, value: unknown): string => field.kind === 'datetime' ? localStamp(value) : asText(value);

/** The form's text back into the record's own types: '' is null, a yes/no is true or false, a number is a number. */
export const fromText = (field: EditField, text: string): unknown => {
  if (field.kind === 'yesno') return text === 'yes';
  const trimmed = text.trim();
  if (trimmed === '') return null;
  if (field.kind === 'number') return Number(trimmed);
  if (field.kind === 'datetime') { const at = new Date(trimmed); return Number.isNaN(at.getTime()) ? trimmed : at.toISOString(); }
  return trimmed;
};

/** What stops the form being saved, by field. */
export const formProblems = (fields: readonly EditField[], values: Readonly<Record<string, string>>): Record<string, string> => {
  const problems: Record<string, string> = {};
  for (const field of fields) {
    const value = values[field.key] ?? '';
    if (!field.optional && field.kind !== 'yesno' && value.trim() === '') problems[field.key] = `Enter ${field.label.toLowerCase()}.`;
    else if (field.kind === 'number' && value.trim() !== '' && !Number.isFinite(Number(value))) problems[field.key] = 'Enter a number.';
    else if (field.kind === 'datetime' && value.trim() !== '' && Number.isNaN(new Date(value.trim()).getTime())) problems[field.key] = 'Enter a date and time.';
    else {
      const problem = field.problem?.(value, values);
      if (problem) problems[field.key] = problem;
    }
  }
  return problems;
};

/**
 * A section of a record that can be changed. It shows `children` until "Change" is pressed, then a form of
 * `fields`. Nothing is sent until "Save" is pressed, and only fields whose value changed are sent. `save` is
 * given the record as shown and the changes, and answers with the record as it now stands.
 */
export const EditFields = ({ title, what, role, record, fields, save, onSaved, children, note, may = true, confirm, confirmLabel = 'Save anyway' }: {
  title: string;
  /** What is saved, for the messages: 'the contact details'. */
  what: string;
  /** What the role must include, for a refusal: 'changing contacts'. */
  role: string;
  record: Whole;
  fields: readonly EditField[];
  save: (shown: Whole, changes: Whole) => Promise<Whole>;
  onSaved: (now: Whole) => void;
  children: ReactNode;
  note?: ReactNode;
  /** False when the role may not save this: the section then only shows. */
  may?: boolean;
  /**
   * For a save that sets off something that cannot be undone, such as a message to a student: given the changes,
   * the sentence to show before sending. The person must then press the button a second time, worded by `confirmLabel`.
   */
  confirm?: (changes: Whole) => string | undefined;
  confirmLabel?: string;
}) => {
  const own = useId();
  const start = () => Object.fromEntries(fields.map(field => [field.key, textFor(field, record[field.key])]));
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<Record<string, string>>(start);
  const [checked, setChecked] = useState(false);
  const [step, setStep] = useState<SaveStep>({ at: 'idle' });
  const [asking, setAsking] = useState<string>();
  const problems = formProblems(fields, values);
  // A date and time left as shown goes back exactly as it came, seconds included, so it is never counted as a change.
  const edited = Object.fromEntries(fields.map(field => [field.key, field.kind === 'datetime' && (values[field.key] ?? '') === textFor(field, record[field.key]) ? record[field.key] ?? null : fromText(field, values[field.key] ?? '')]));
  const shown = Object.fromEntries(fields.map(field => [field.key, record[field.key] ?? null]));
  const changes = changesFrom(shown, edited);
  const nothing = Object.keys(changes).length === 0;
  const busy = step.at === 'saving';

  const begin = () => { setValues(start()); setChecked(false); setStep({ at: 'idle' }); setAsking(undefined); setOpen(true); };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setChecked(true);
    if (busy || nothing || Object.keys(problems).length > 0) return;
    const warning = confirm?.(changes);
    // The first press shows what the save will set off; only the second press sends.
    if (warning && asking !== warning) { setAsking(warning); return; }
    setAsking(undefined);
    setStep({ at: 'saving' });
    save(record, changes).then(
      now => { onSaved(now); setStep({ at: 'saved' }); setOpen(false); },
      (error: unknown) => {
        const next = failureStep(error, role);
        setStep(next);
        // Unknown: the form closes, so the same change cannot be sent a second time blindly.
        if (next.at === 'unknown') setOpen(false);
      }
    );
  };
  const label = (key: string) => fields.find(field => field.key === key)?.label ?? key;

  return (
    <section className="card record-section edit-section" aria-labelledby={`${own}-title`}>
      <div className="edit-head">
        <h2 id={`${own}-title`}>{title}</h2>
        {may && !open && step.at !== 'unknown' && <System><Button onClick={begin}>Change</Button></System>}
      </div>
      {step.at === 'saved' && <p className="saved-note" role="status">Saved. {what[0]?.toUpperCase()}{what.slice(1)} are now as shown.</p>}
      {step.at === 'unknown' && (
        <p className="banner" role="alert">onCourse did not answer, so it is not known whether {what} were saved. Reload the page and check them before changing anything again.</p>
      )}
      {!open && children}
      {open && (
        <System className="edit-form-wrap">
          <form className="edit-form" onSubmit={submit} noValidate>
            {fields.map(field => {
              const id = `${own}-${field.key}`;
              const problem = checked ? problems[field.key] : undefined;
              const common = { id, disabled: busy, 'aria-invalid': problem ? true : undefined, 'aria-describedby': [problem && `${id}-problem`, field.hint && `${id}-hint`].filter(Boolean).join(' ') || undefined };
              const value = values[field.key] ?? '';
              const set = (next: string) => { setAsking(undefined); setValues(current => ({ ...current, [field.key]: next })); };
              return (
                <div className={field.kind === 'textarea' ? 'oc-field edit-wide' : 'oc-field'} key={field.key}>
                  <label htmlFor={id}>{field.label}{field.optional && <span className="edit-optional"> (optional)</span>}</label>
                  {field.kind === 'textarea' ? <textarea className="oc-input edit-area" rows={4} value={value} onChange={event => set(event.target.value)} {...common} />
                    : field.kind === 'select' || field.kind === 'yesno' ? (
                      <select className="oc-input" value={value} onChange={event => set(event.target.value)} {...common}>
                        {field.kind === 'yesno' ? <><option value="yes">Yes</option><option value="no">No</option></>
                          : <>{field.optional && <option value="">Not set</option>}{(field.options ?? []).map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</>}
                      </select>
                    ) : <input className="oc-input" type={field.kind === 'datetime' ? 'datetime-local' : field.kind ?? 'text'} value={value} onChange={event => set(event.target.value)} {...common} />}
                  {field.hint && <p className="edit-hint" id={`${id}-hint`}>{field.hint}</p>}
                  {problem && <p className="oc-error" id={`${id}-problem`}>{problem}</p>}
                </div>
              );
            })}
            {step.at === 'refused' && <p className="banner edit-wide" role="alert">Nothing was saved. {step.reason}</p>}
            {step.at === 'moved' && (
              <p className="banner edit-wide" role="alert">Nothing was saved. Someone else changed {step.fields.map(label).join(', ')} since you opened this. Cancel, reload the page and make your change again.</p>
            )}
            {note && <div className="edit-wide">{note}</div>}
            {asking && <p className="banner edit-wide" role="alert">{asking}</p>}
            <div className="edit-actions edit-wide">
              <Button primary type="submit" disabled={busy || (checked && nothing)}>{busy ? 'Saving…' : asking ? confirmLabel : 'Save'}</Button>
              <Button type="button" disabled={busy} onClick={() => setOpen(false)}>Cancel</Button>
              <span className="edit-hint">{nothing ? 'Nothing has changed yet.' : `Saves ${Object.keys(changes).map(label).join(', ')}. Nothing else changes.`}</span>
            </div>
          </form>
        </System>
      )}
    </section>
  );
};
