import { useId, useState, type FormEvent } from 'react';
import { ApiError } from '../api/http';
import { OUTCOME_RESULTS, setOutcomeResult, type OutcomeRecord } from '../api/records';
import { Section } from './kit';
import { outcomeStanding } from './recordRules';

type Saving = { status: 'idle' } | { status: 'saving' } | { status: 'saved' } | { status: 'refused'; message: string };

const refusal = (error: unknown): string => {
  if (!(error instanceof ApiError)) return 'The result could not be saved. Nothing was changed.';
  if (error.failure === 'forbidden') return 'Your role does not allow changing an outcome. Nothing was changed.';
  if (error.failure === 'signed-out') return 'You have been signed out. Nothing was changed.';
  if (error.failure === 'rejected') return `onCourse did not accept that${error.detail ? `: ${error.detail}` : ''}. Nothing was changed.`;
  return 'onCourse could not be reached. Nothing was changed.';
};

/**
 * The result of one outcome, and the one thing this client can change about it. Nothing is sent until
 * "Save result" is pressed, and only the result changes. `onSaved` tells the page what the result is now.
 */
export const OutcomeResult = ({ value, result, onSaved }: { value: OutcomeRecord; result: string | null; onSaved: (result: string) => void }) => {
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState(result ?? 'Not set');
  const [saving, setSaving] = useState<Saving>({ status: 'idle' });
  const field = useId();
  const standing = outcomeStanding({ status: result });
  const unchanged = chosen === (result ?? 'Not set');

  const save = (event: FormEvent) => {
    event.preventDefault();
    if (unchanged || saving.status === 'saving') return;
    setSaving({ status: 'saving' });
    setOutcomeResult(String(value.id), chosen)
      .then(() => { onSaved(chosen); setSaving({ status: 'saved' }); setOpen(false); })
      .catch((error: unknown) => setSaving({ status: 'refused', message: refusal(error) }));
  };

  return (
    <Section title="Result">
      <p className="result-now"><span className={`mark mark-${standing.tone}`}>{standing.label}</span></p>
      {saving.status === 'saved' && <p className="saved-note" role="status">Result saved.</p>}
      {!open && (
        <button type="button" className="button button-quiet" onClick={() => { setChosen(result ?? 'Not set'); setSaving({ status: 'idle' }); setOpen(true); }}>Change the result</button>
      )}
      {open && (
        <form className="result-form" onSubmit={save}>
          <label htmlFor={field}>New result</label>
          <select id={field} value={chosen} onChange={event => setChosen(event.target.value)} disabled={saving.status === 'saving'}>
            {OUTCOME_RESULTS.map(option => <option key={option} value={option}>{option === 'Not set' ? 'Not marked yet' : option}</option>)}
          </select>
          {value.hasCertificate && (
            <p className="banner">This outcome is on a certificate. Changing the result here does not change a certificate that has already been printed.</p>
          )}
          {saving.status === 'refused' && <p className="banner" role="alert">{saving.message}</p>}
          <div className="form-actions">
            <button type="submit" className="button" disabled={unchanged || saving.status === 'saving'}>{saving.status === 'saving' ? 'Saving…' : 'Save result'}</button>
            <button type="button" className="button button-quiet" disabled={saving.status === 'saving'} onClick={() => setOpen(false)}>Cancel</button>
          </div>
          <p className="muted">Only the result changes. It is saved to onCourse when you press Save result.</p>
        </form>
      )}
    </Section>
  );
};
