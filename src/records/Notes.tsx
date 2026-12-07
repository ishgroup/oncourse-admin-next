import { useId, useState, type FormEvent } from 'react';
import { apiRequest, ApiError } from '../api/http';
import { tidyNote } from '../lists/rules';
import { Section, usePart, When } from './kit';

export interface Note { id: number; message: string; created: string | null; createdBy: string | null }

const notesPath = (entity: string, id: number) => `/list/entity/note?entityName=${encodeURIComponent(entity)}&entityId=${id}`;

export const getNotes = async (entity: string, id: number, signal?: AbortSignal): Promise<Note[]> => {
  const answer = await apiRequest<{ id?: number | null; message?: string | null; created?: string | null; createdBy?: string | null }[]>(notesPath(entity, id), { signal });
  return (Array.isArray(answer) ? answer : [])
    .flatMap(note => typeof note.id === 'number' ? [{ id: note.id, message: tidyNote(note.message), created: note.created ?? null, createdBy: note.createdBy ?? null }] : [])
    .sort((a, b) => (b.created ?? '').localeCompare(a.created ?? '') || b.id - a.id);
};

/**
 * Adds a note. This saves. The note service can answer "done" when it has in fact failed and only logged the
 * fault, so its answer is not taken as proof: the notes are read again and the new one looked for.
 */
export const addNote = async (entity: string, id: number, message: string, before: readonly Note[]): Promise<'saved' | 'missing'> => {
  await apiRequest<void>(notesPath(entity, id), { method: 'POST', body: { message, entityName: entity, entityId: id }, noAnswer: true });
  const after = await getNotes(entity, id);
  const known = new Set(before.map(note => note.id));
  return after.some(note => !known.has(note.id) && note.message === tidyNote(message)) ? 'saved' : 'missing';
};

type Step = { at: 'idle' } | { at: 'saving' } | { at: 'saved' } | { at: 'refused'; reason: string } | { at: 'unknown' };

/**
 * The notes staff have written on a record, newest first, and a box to add one. Changing or deleting a note
 * needs a special right and stays on the existing screen.
 */
export const Notes = ({ entity, id }: { entity: string; id: number }) => {
  const [reads, setReads] = useState(0);
  const part = usePart(signal => getNotes(entity, id, signal), `notes:${entity}:${id}:${reads}`);
  const [text, setText] = useState('');
  const [step, setStep] = useState<Step>({ at: 'idle' });
  const [empty, setEmpty] = useState(false);
  const ids = useId();
  const notes = part.status === 'ready' ? part.value : [];

  const add = (event: FormEvent) => {
    event.preventDefault();
    const message = text.trim();
    if (!message) { setEmpty(true); return; }
    if (step.at === 'saving' || part.status !== 'ready') return;
    setStep({ at: 'saving' });
    addNote(entity, id, message, notes).then(
      outcome => {
        if (outcome === 'saved') { setText(''); setStep({ at: 'saved' }); } else setStep({ at: 'unknown' });
        setReads(count => count + 1);
      },
      (error: unknown) => {
        if (error instanceof ApiError && (error.failure === 'rejected' || error.failure === 'forbidden')) setStep({ at: 'refused', reason: error.failure === 'forbidden' ? 'Your role does not include writing notes here.' : error.detail ?? 'onCourse refused and gave no reason.' });
        else { setStep({ at: 'unknown' }); setReads(count => count + 1); }
      }
    );
  };

  return (
    <Section title="Notes" count={part.status === 'ready' ? notes.length : undefined}>
      {part.status === 'loading' && <p className="muted" role="status">Loading…</p>}
      {part.status === 'failed' && <p className="muted">The notes could not be loaded. The rest of the record is unaffected.</p>}
      {part.status === 'ready' && (
        <>
          <form className="note-form" onSubmit={add} noValidate>
            <label htmlFor={`${ids}-note`}>Add a note</label>
            <textarea id={`${ids}-note`} rows={3} value={text} disabled={step.at === 'saving'} aria-invalid={empty ? true : undefined}
              onChange={event => { setText(event.target.value); setEmpty(false); if (step.at !== 'saving') setStep({ at: 'idle' }); }} />
            {empty && <span className="user-problem">Write the note first.</span>}
            <span className="muted">Anyone at your college who can open this record can read it. A note cannot be changed here once added.</span>
            <p className="form-actions"><button type="submit" className="button" disabled={step.at === 'saving'}>{step.at === 'saving' ? 'Adding' : 'Add note'}</button></p>
          </form>
          {step.at === 'saved' && <p className="banner banner-done" role="status">Note added.</p>}
          {step.at === 'refused' && <p className="banner" role="alert"><strong>Nothing was saved.</strong> {step.reason}</p>}
          {step.at === 'unknown' && <p className="banner" role="alert">The note does not appear below, so it may not have been saved. Your text is still in the box. Check the list before adding it again.</p>}
          {notes.length === 0 ? <p className="muted">No notes yet.</p> : (
            <ul className="note-list">
              {notes.map(note => (
                <li key={note.id}>
                  <p className="note-text">{note.message}</p>
                  <p className="muted note-by">{note.createdBy ?? 'Unknown'}{note.created && <> · <When value={note.created} /></>}</p>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Section>
  );
};
