import { useId, useState, type FormEvent } from 'react';
import { apiRequest } from '../api/http';
import { buildSearch } from '../lists/rules';
import { Finder } from '../quote/QuotePage';
import { failureStep, type SaveStep } from '../save/save';
import { useMayChange } from '../save/useMayChange';
import { Button, System } from '../ui';
import { Section } from './kit';
import '../save/save.css';

export interface WaitingStudent { id: number; name: string; email: string | null }

/** Students matching what was typed. Only students can wait for a course, so only students are found. What was typed is quoted. */
export const findStudents = async (typed: string, signal?: AbortSignal): Promise<WaitingStudent[]> => {
  const search = buildSearch(typed, ['firstName', 'lastName', 'email']);
  if (!search) return [];
  const answer = await apiRequest<{ rows: { id: string; values: (string | null)[] }[] }>(`/list/plain?entity=Contact&columns=firstName,lastName,email&search=${encodeURIComponent(`(${search}) and isStudent is true`)}&pageSize=8`, { signal });
  return answer.rows.map(row => ({ id: Number(row.id), name: [row.values[0], row.values[1]].filter(Boolean).join(' ') || 'No name', email: row.values[2] ?? null }));
};

/** A new waiting list entry as the server expects one. Nothing is stated beyond what was chosen and typed. */
export const newWaitingBody = (courseId: number, contactId: number, places: number, note: string) =>
  ({ contactId, courseId, studentCount: places, privateNotes: note.trim() || null, studentNotes: null, sites: [], tags: [], customFields: {} });

export const placesProblem = (typed: string): string | undefined => /^[1-9]\d*$/.test(typed.trim()) ? undefined : 'Enter a whole number, 1 or more.';

/**
 * Puts a student on a course's waiting list. This saves. The server refuses a second entry for the same student
 * and course, and its reason is shown. When no answer comes the form locks: the list below is the place to check.
 */
export const AddToWaitingList = ({ courseId, courseName, onAdded }: { courseId: number; courseName: string; onAdded: () => void }) => {
  const own = useId();
  const may = useMayChange('/list/entity/waitingList', 'POST');
  const [student, setStudent] = useState<WaitingStudent>();
  const [places, setPlaces] = useState('1');
  const [note, setNote] = useState('');
  const [checked, setChecked] = useState(false);
  const [step, setStep] = useState<SaveStep>({ at: 'idle' });
  const [added, setAdded] = useState<string>();
  if (!may) return null;
  const problem = placesProblem(places);
  const tooLong = note.length > 32000;
  const busy = step.at === 'saving';

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setChecked(true);
    if (!student || problem || tooLong || busy) return;
    setStep({ at: 'saving' });
    apiRequest<void>('/list/entity/waitingList', { method: 'POST', body: newWaitingBody(courseId, student.id, Number(places), note), noAnswer: true }).then(
      () => { setAdded(student.name); setStudent(undefined); setPlaces('1'); setNote(''); setChecked(false); setStep({ at: 'saved' }); onAdded(); },
      (error: unknown) => { setStep(failureStep(error, 'adding to waiting lists')); onAdded(); }
    );
  };

  return (
    <Section title="Add to the waiting list">
      {step.at === 'saved' && added && <p className="saved-note" role="status">Added. {added} is on the waiting list for {courseName}.</p>}
      {step.at === 'unknown' ? (
        <p className="banner" role="alert">onCourse did not answer, so it is not known whether {student?.name ?? 'the student'} was added. Check the waiting list below, and reload the page before adding anyone else.</p>
      ) : (
        <>
          {!student && <Finder<WaitingStudent> label="Find the student" hint="First name, last name or email" find={findStudents} has={() => false} onAdd={setStudent} row={item => <>{item.name}{item.email && <span className="quiet"> · {item.email}</span>}</>} />}
          {!student && <p className="muted">Only people who are already students are found. A new person is added first, from Contacts.</p>}
          {student && (
            <System className="edit-form-wrap">
              <form className="edit-form" onSubmit={submit} noValidate>
                <p className="edit-wide add-waiting-who"><strong>{student.name}</strong>{student.email && <span className="edit-hint"> · {student.email}</span>} <Button type="button" disabled={busy} onClick={() => { setStudent(undefined); setStep({ at: 'idle' }); }}>Choose someone else</Button></p>
                <div className="oc-field">
                  <label htmlFor={`${own}-places`}>Places wanted</label>
                  <input className="oc-input" id={`${own}-places`} inputMode="numeric" value={places} disabled={busy} onChange={event => setPlaces(event.target.value)} aria-invalid={checked && problem ? true : undefined} aria-describedby={checked && problem ? `${own}-places-problem` : undefined} />
                  {checked && problem && <p className="oc-error" id={`${own}-places-problem`}>{problem}</p>}
                </div>
                <div className="oc-field edit-wide">
                  <label htmlFor={`${own}-note`}>Staff note<span className="edit-optional"> (optional)</span></label>
                  <textarea className="oc-input edit-area" id={`${own}-note`} rows={3} value={note} disabled={busy} onChange={event => setNote(event.target.value)} aria-invalid={tooLong ? true : undefined} />
                  {tooLong && <p className="oc-error">A staff note cannot be longer than 32,000 characters.</p>}
                </div>
                {step.at === 'refused' && <p className="banner edit-wide" role="alert">Nothing was saved. {step.reason}</p>}
                <div className="edit-actions edit-wide"><Button primary type="submit" disabled={busy}>{busy ? 'Adding…' : 'Add to the waiting list'}</Button></div>
              </form>
            </System>
          )}
        </>
      )}
    </Section>
  );
};
