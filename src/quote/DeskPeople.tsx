import { useEffect, useId, useState, type KeyboardEvent } from 'react';
import { formatMoney } from '../lists/rules';
import { useLater, worthSearching } from '../lists/useLater';
import { findDeskPeople } from './api';
import { enterPicks, initialsOf, type DeskPerson } from './deskRules';

type Found = { at: 'idle' } | { at: 'looking' } | { at: 'failed' } | { at: 'found'; for: string; people: DeskPerson[] };

/**
 * The front desk's person search, to Sambid's design: one large box, results as rows with the details that tell
 * two people of one name apart, and Select. Nothing personal is shown until staff search: the person being served
 * can often see the screen. Enter picks only when there is exactly one match.
 */
export const DeskPeople = ({ label, has, onSelect }: { label: string; has: (id: number) => boolean; onSelect: (person: DeskPerson) => void }) => {
  const ids = useId();
  const [typed, setTyped] = useState('');
  const [found, setFound] = useState<Found>({ at: 'idle' });
  const settled = useLater(typed);

  useEffect(() => {
    if (!worthSearching(settled)) { setFound({ at: 'idle' }); return; }
    const stop = new AbortController();
    setFound({ at: 'looking' });
    findDeskPeople(settled, stop.signal).then(people => setFound({ at: 'found', for: settled.trim(), people }), () => { if (!stop.signal.aborted) setFound({ at: 'failed' }); });
    return () => stop.abort();
  }, [settled]);

  const matches = found.at === 'found' ? found.people.filter(person => !has(person.id)) : [];
  const pick = (person: DeskPerson) => { onSelect(person); setTyped(''); setFound({ at: 'idle' }); };
  const onKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    // Only once the results on screen are for what is in the box.
    const only = found.at === 'found' && found.for === typed.trim() ? enterPicks(matches) : undefined;
    if (only) pick(only);
  };

  return (
    <div className="desk-people">
      <label className="visually-hidden" htmlFor={`${ids}-box`}>{label}</label>
      <input className="desk-bigsearch" id={`${ids}-box`} type="search" role="searchbox" autoComplete="off" spellCheck={false} placeholder="e.g. Olivia, or 0400 555 200" value={typed}
        onChange={event => setTyped(event.target.value)} onKeyDown={onKey} aria-describedby={`${ids}-hint`} />
      <p className="desk-search-hint" id={`${ids}-hint`}>Search by name, email or mobile.{matches.length === 1 ? ' Press Enter to pick this person.' : ''}</p>
      <div aria-live="polite">
        {found.at === 'looking' && <p className="muted">Searching…</p>}
        {found.at === 'failed' && <p className="banner" role="alert">The search could not be run. Try again.</p>}
        {found.at === 'found' && found.people.length === 0 && <p className="muted desk-empty">No student matches “{found.for}”. Add them as a new walk-in student below.</p>}
        {found.at === 'found' && found.people.length > 0 && matches.length === 0 && <p className="muted desk-empty">Everyone matching “{found.for}” is already chosen.</p>}
      </div>
      {matches.length > 0 && (
        <ul className="plain-list desk-picks" aria-label="People found">
          {matches.map(person => (
            <li className="desk-pick" key={person.id}>
              <span className="desk-avatar" aria-hidden="true">{initialsOf(person.name)}</span>
              <span className="desk-pick-who">
                <strong>{person.name}</strong>
                <span className="desk-pick-how">{[person.email, person.mobile].filter(Boolean).join(' · ') || 'No email or mobile recorded'}</span>
              </span>
              {person.owing !== undefined && person.owing > 0 && <span className="oc-badge oc-badge--bad">{formatMoney(person.owing)} owing</span>}
              <button type="button" className="oc-btn oc-btn--primary" aria-label={`Select ${person.name}`} onClick={() => pick(person)}>Select</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
