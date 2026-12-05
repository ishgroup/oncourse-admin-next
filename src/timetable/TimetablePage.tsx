import { useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { apiRequest } from '../api/http';
import { withRetry } from '../api/retry';
import { RecordLink, usePart } from '../records/kit';
import { areaByKey, FUNCTIONS } from '../registry';
import { useSession } from '../session/SessionContext';
import { Band } from '../shell/Band';
import { byDay, fortnight, inGroups, timeRange, whereHeld, type TimetableSession } from './rules';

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

  const days = part.status === 'ready' ? byDay(part.value, now) : [];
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
        {days.map(day => (
          <section key={day.key} className="card record-section" aria-label={day.heading}>
            <h2>{day.heading}{day.today && <span className="mark mark-success timetable-today">Today</span>}<span className="count"> {day.sessions.length}</span></h2>
            <div className="roll">
              <table className="roll-table">
                <thead><tr><th scope="col">Time</th><th scope="col">Class</th><th scope="col">Where</th><th scope="col">Tutors</th></tr></thead>
                <tbody>
                  {day.sessions.map(session => (
                    <tr key={session.id}>
                      <td className="short">{timeRange(session)}</td>
                      <td className="link"><RecordLink entity="CourseClass" id={session.classId}>{session.name ?? 'Class'}</RecordLink> <span className="quiet">{session.code}</span></td>
                      <td>{whereHeld(session) || <span className="quiet">No room set</span>}</td>
                      <td>{session.tutors?.join(', ') || <span className="quiet">No tutor set</span>}</td>
                    </tr>
                  ))}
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
