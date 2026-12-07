import { useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { getClass, getClassAttendance, getClassSessions, saveAttendance, type ClassRecord, type ClassSession, type StudentAttendance } from '../api/classes';
import { ApiError } from '../api/http';
import { usePart } from '../records/kit';
import { areaByKey } from '../registry';
import { Band } from '../shell/Band';
import { timeRange } from '../timetable/rules';
import { changed, CHOICE_LABEL, CHOICES, markOf, missingReasons, noteOf, tally, toSave, type Drafts } from './rules';

const dayOf = new Intl.DateTimeFormat('en-AU', { weekday: 'long', day: 'numeric', month: 'long' });

type Saving = { at: 'idle' } | { at: 'saving' } | { at: 'saved'; count: number } | { at: 'refused'; reason: string } | { at: 'unknown' };

/**
 * The roll of one session: who was here. It saves marks through the existing attendance service, only the
 * lines that changed. Marking is easy to correct, so there is no confirm step; the result is always stated.
 */
export const RollPage = () => {
  const { classId = '', sessionId = '' } = useParams();
  const area = areaByKey('delivery');
  const [reads, setReads] = useState(0);
  const part = usePart<{ record: ClassRecord; sessions: ClassSession[]; marks: StudentAttendance[] }>(async signal => {
    const [record, sessions, marks] = await Promise.all([getClass(classId, signal), getClassSessions(classId, signal), getClassAttendance(classId, signal)]);
    return { record, sessions, marks };
  }, `roll:${classId}:${reads}`);
  const [drafts, setDrafts] = useState<Drafts>({});
  const [saving, setSaving] = useState<Saving>({ at: 'idle' });
  const [checked, setChecked] = useState(false);

  const session = part.status === 'ready' ? part.value.sessions.find(item => String(item.id) === sessionId) : undefined;
  const lines = useMemo(() => part.status === 'ready' ? part.value.marks.filter(mark => String(mark.sessionId) === sessionId).sort((a, b) => a.contactName.localeCompare(b.contactName)) : [], [part, sessionId]);

  if (!area || !/^\d+$/.test(classId) || !/^\d+$/.test(sessionId)) return <Navigate to="/timetable" replace />;
  const title = part.status === 'ready' ? `Roll: ${part.value.record.courseName}` : 'Roll';
  const band = <Band area={area} title={title} within={{ title: 'Timetable', to: '/timetable' }} />;

  if (part.status === 'loading') return <>{band}<div className="page"><p className="muted" role="status">Reading the roll.</p></div></>;
  if (part.status === 'failed' || !session) return <>{band}<div className="page"><p className="banner" role="alert">This roll could not be read. The class or session may not exist, or your role may not include it.</p><p><Link to="/timetable">Back to the timetable</Link></p></div></>;

  const { record } = part.value;
  const waiting = changed(lines, drafts);
  const without = missingReasons(lines, drafts);
  const counts = tally(lines, drafts);
  const notStarted = new Date(session.start) > new Date();
  const busy = saving.at === 'saving';
  const set = (id: number, more: { type?: string; note?: string }) => { setDrafts(current => ({ ...current, [id]: { ...current[id], ...more } })); if (saving.at !== 'saving') setSaving({ at: 'idle' }); };
  const everyoneHere = () => { setDrafts(current => Object.fromEntries(lines.map(line => [line.id, markOf(line, current) === 'Unmarked' ? { ...current[line.id], type: 'Attended' } : current[line.id] ?? {}]))); setSaving({ at: 'idle' }); };

  const save = () => {
    setChecked(true);
    if (busy || waiting.length === 0 || without.length > 0) return;
    const sending = toSave(lines, drafts);
    setSaving({ at: 'saving' });
    saveAttendance(classId, sending).then(
      () => { setSaving({ at: 'saved', count: sending.length }); setDrafts({}); setChecked(false); setReads(count => count + 1); },
      (error: unknown) => {
        // A refusal is certain: nothing was saved. Anything else may have been saved before the answer was lost.
        if (error instanceof ApiError && (error.failure === 'rejected' || error.failure === 'forbidden')) setSaving({ at: 'refused', reason: error.detail ?? 'onCourse refused and gave no reason.' });
        else setSaving({ at: 'unknown' });
      }
    );
  };

  return (
    <>
      {band}
      <div className="page roll-page">
        <header className="roll-head">
          <h2>{dayOf.format(new Date(session.start))}, {timeRange(session)}</h2>
          <p className="muted"><Link to={`/list/classes/${classId}`}>{record.courseName}</Link> {record.courseCode}-{record.code}{session.room ? ` · ${[session.room, session.site].filter(Boolean).join(', ')}` : ''}</p>
        </header>

        {notStarted && <p className="banner">This session has not started yet. You can still mark it, but check you have the right day.</p>}
        {saving.at === 'saved' && <p className="banner banner-done" role="status">Saved. {saving.count} {saving.count === 1 ? 'mark was' : 'marks were'} recorded.</p>}
        {saving.at === 'refused' && <p className="banner" role="alert"><strong>Nothing was saved.</strong> {saving.reason}</p>}
        {saving.at === 'unknown' && <p className="banner" role="alert">onCourse did not answer, so it is not known whether the roll was saved. <button type="button" className="link-button" onClick={() => { setDrafts({}); setSaving({ at: 'idle' }); setReads(count => count + 1); }}>Read the roll again</button> before changing anything.</p>}

        {lines.length === 0 ? <p className="muted">Nobody is enrolled for this session, so there is no roll to mark.</p> : (
          <>
            <p className="roll-tally" aria-live="polite"><strong>{counts.here}</strong> here · <strong>{counts.absent}</strong> absent · <strong>{counts.unmarked}</strong> not marked</p>
            {counts.unmarked > 0 && <p><button type="button" className="button button-quiet" disabled={busy} onClick={everyoneHere}>Mark the {counts.unmarked === lines.length ? 'whole class' : 'rest'} as here</button></p>}
            <ul className="roll-lines">
              {lines.map(line => {
                const mark = markOf(line, drafts);
                const needsReason = mark === 'Absent with reason';
                const lacking = checked && needsReason && !noteOf(line, drafts).trim();
                return (
                  <li key={line.id} data-changed={waiting.some(item => item.id === line.id)}>
                    <fieldset disabled={busy}>
                      <legend>{line.contactName}</legend>
                      {mark === 'Partial' ? <p className="muted roll-partial">Marked as part attendance. Change the times in existing onCourse, or choose a mark here to replace it.</p> : null}
                      <div className="roll-choices">
                        {CHOICES.map(choice => (
                          <label key={choice} className="roll-choice">
                            <input type="radio" name={`mark-${line.id}`} checked={mark === choice} onChange={() => set(line.id, { type: choice })} />
                            <span>{CHOICE_LABEL[choice]}</span>
                          </label>
                        ))}
                      </div>
                      {needsReason && (
                        <div className="user-field roll-reason">
                          <label htmlFor={`reason-${line.id}`}>Reason for {line.contactName}</label>
                          <input id={`reason-${line.id}`} type="text" value={noteOf(line, drafts)} maxLength={500} aria-invalid={lacking ? true : undefined} onChange={event => set(line.id, { note: event.target.value })} />
                          {lacking && <span className="user-problem">Write the reason, or choose Absent.</span>}
                        </div>
                      )}
                    </fieldset>
                  </li>
                );
              })}
            </ul>
            <div className="roll-save">
              {checked && without.length > 0 && <p className="user-problem" role="alert">{without.length} {without.length === 1 ? 'student is' : 'students are'} marked absent with a reason and no reason is written.</p>}
              <button type="button" className="button desk-button" disabled={busy || waiting.length === 0} onClick={save}>{busy ? 'Saving' : waiting.length === 0 ? 'Nothing to save' : `Save ${waiting.length} ${waiting.length === 1 ? 'mark' : 'marks'}`}</button>
              <Link to={`/list/classes/${classId}`}>Back to the class</Link>
            </div>
          </>
        )}
      </div>
    </>
  );
};
