import { useEffect, useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { getClass, getClassAttendance, type ClassRecord, type StudentAttendance } from '../api/classes';
import { apiRequest } from '../api/http';
import { withRetry } from '../api/retry';
import { classPlaces } from '../records/classRules';
import { RecordLink, usePart } from '../records/kit';
import { areaByKey, FUNCTIONS } from '../registry';
import { useSession } from '../session/SessionContext';
import { Band } from '../shell/Band';
import { byDay, fortnight, gaps, gather, inGroups, nowCue, rollState, timeRange, whereHeld, type Cue, type TimetableSession } from './rules';

const CueMark = ({ cue }: { cue: Cue | undefined }) => cue ? <span className={cue.tone === 'plain' ? 'mark' : `mark mark-${cue.tone}`}>{cue.text}</span> : null;

/**
 * Two weeks of sessions across every class, read only. The server is asked twice, as the existing timetable
 * asks it: first which sessions fall in the two weeks, then for the detail of those sessions.
 */
const loadSessions = async (from: Date, to: Date, signal: AbortSignal): Promise<TimetableSession[]> => {
  const found = await withRetry(() => apiRequest<{ id: number }[]>('/timetable/session', { method: 'POST', body: { from: from.toISOString(), to: to.toISOString() }, signal }));
  const ids = found.map(item => item.id).filter(id => Number.isInteger(id));
  const parts = await Promise.all(inGroups(ids, 40).map(group => withRetry(() => apiRequest<TimetableSession[]>(`/timetable/session?ids=${group.join(',')}`, { signal }))));
  return parts.flat();
};

export const TimetablePage = () => {
  const { canOpen } = useSession();
  const [offset, setOffset] = useState(0);
  const now = useMemo(() => new Date(), []);
  const range = useMemo(() => fortnight(now, offset), [now, offset]);
  const part = usePart<TimetableSession[]>(signal => loadSessions(range.from, range.to, signal), `timetable:${offset}`);
  const entry = FUNCTIONS.find(candidate => candidate.key === 'timetable');
  const area = entry ? areaByKey(entry.area) : undefined;
  if (!entry || !area || !canOpen(entry)) return <Navigate to="/areas" replace />;

  // How full each class is, and the marks of classes with a session already started, are asked for after the
  // timetable is on screen. A class whose answer does not come simply shows nothing in that place.
  const [classes, setClasses] = useState<Record<number, ClassRecord>>({});
  const [marks, setMarks] = useState<Record<number, StudentAttendance[]>>({});
  const shown = part.status === 'ready' ? part.value : undefined;
  useEffect(() => {
    if (!shown) return;
    const controller = new AbortController();
    const ids = (list: readonly TimetableSession[]) => [...new Set(list.flatMap(session => session.classId === null ? [] : [session.classId]))];
    const started = shown.filter(session => new Date(session.start) <= now);
    void gather(ids(shown), id => getClass(String(id), controller.signal)).then(found => { if (!controller.signal.aborted) setClasses(found); });
    void gather(ids(started), id => getClassAttendance(String(id), controller.signal)).then(found => { if (!controller.signal.aborted) setMarks(found); });
    return () => controller.abort();
  }, [shown, now]);

  const days = part.status === 'ready' ? byDay(part.value, now) : [];
  const missing = part.status === 'ready' ? gaps(part.value) : 0;
  const total = part.status === 'ready' ? part.value.length : 0;
  return (
    <>
      <Band area={area} title="Timetable" currentList="timetable" action={<a className="button button-quiet" href={entry.legacyPath}>Open in existing onCourse</a>} />
      <div className="page page-wide">
        <div className="timetable-bar">
          <h2 aria-live="polite">{range.label}</h2>
          <div className="form-actions">
            <button type="button" className="button button-quiet" onClick={() => setOffset(value => value - 1)}>Earlier</button>
            <button type="button" className="button button-quiet" onClick={() => setOffset(0)} disabled={offset === 0}>From today</button>
            <button type="button" className="button button-quiet" onClick={() => setOffset(value => value + 1)}>Later</button>
          </div>
        </div>
        {part.status === 'loading' && <p className="muted" role="status">Loading…</p>}
        {part.status === 'failed' && <div className="banner" role="alert">The timetable could not be loaded. Your role may not include it, or onCourse could not be reached.</div>}
        {part.status === 'ready' && total === 0 && <p className="muted">No sessions are timetabled in these two weeks.</p>}
        {missing > 0 && <p className="banner timetable-gaps">{missing} {missing === 1 ? 'session needs' : 'sessions need'} a room or a tutor in these two weeks.</p>}
        {days.map((day, index) => (
          <section key={day.key} className="card record-section" aria-label={day.heading}>
            <h2>{day.heading}{day.today && <span className="mark mark-success timetable-today">Today</span>}<span className="count"> {day.sessions.length} {day.sessions.length === 1 ? 'session' : 'sessions'}</span></h2>
            <div className="roll">
              {/* Every day uses the same columns, so the eye can run down the page. The headings are shown once. */}
              <table className="roll-table timetable-table">
                <colgroup><col className="timetable-time" /><col className="timetable-class" /><col className="timetable-places" /><col className="timetable-where" /><col className="timetable-tutors" /></colgroup>
                <thead className={index === 0 ? undefined : 'visually-hidden'}><tr><th scope="col">Time</th><th scope="col">Class</th><th scope="col">Enrolled</th><th scope="col">Where</th><th scope="col">Tutors</th></tr></thead>
                <tbody>
                  {day.sessions.map(session => {
                    const record = session.classId === null ? undefined : classes[session.classId];
                    const places = record ? classPlaces(record) : undefined;
                    const roll = rollState(session, session.classId === null ? undefined : marks[session.classId], now);
                    return (
                      <tr key={session.id}>
                        <td><span className="timetable-clock">{timeRange(session)}</span>{nowCue(session, now) && <span className="detail"><CueMark cue={nowCue(session, now)} /></span>}</td>
                        <td className="link"><RecordLink entity="CourseClass" id={session.classId}>{session.name ?? 'Class'}</RecordLink> <span className="quiet">{session.code}</span>{roll && <span className="detail"><CueMark cue={roll} /></span>}</td>
                        <td>{places && <>{places.enrolled}{places.maximum === null ? '' : ` of ${places.maximum}`}{places.note && <span className="detail"><span className={`mark mark-${places.note.tone}`}>{places.note.text}</span></span>}</>}</td>
                        <td>{whereHeld(session) || <span className="mark mark-attention">No room set</span>}</td>
                        <td>{session.tutors?.join(', ') || <span className="mark mark-attention">No tutor set</span>}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        ))}
        {total > 0 && <p className="muted">{total} {total === 1 ? 'session' : 'sessions'} in these two weeks. Times are shown in your own time zone.</p>}
      </div>
    </>
  );
};
